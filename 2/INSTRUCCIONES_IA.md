## DATA-189 — procedimiento de cotejo de líneas con facsímiles

- Las coordenadas actuales de la cola están verificadas contra los archivos Markdown exactos fijados en el commit upstream `9b46e42725b2a7409d057eed93498682a3801099`; cada archivo queda vinculado por Git blob SHA-1.
- Tomóchic: árabe 763, 957, 1251, 1777, 2605; hebreo 695, 2071; tailandés 3081.
- I Canti: griego 3022, 3853; cirílico 4568, 4576.
- Estas posiciones son líneas de archivo, no páginas de libro. No inferir página/folio mediante estimación: buscar el pasaje en el facsímil, documentar evidencia y revisar cada glifo de forma individual.
- Mantener el Markdown original inalterado hasta aprobar una decisión editorial; cualquier corrección debe ser una transformación trazable con before/after y hash nuevo.
- No publicar ni conservar fragmentos de texto en la cola. Solo líneas, recuentos, script y hash de blob.

## DATA-189 — requisito de revisión por línea de escritura inesperada (5 de diciembre de 2026)

- Para fuentes nuevas, calcular candidatos de línea desde el Markdown bruto fijado antes de la preparación/limpieza. Las líneas son base 1 e incluyen frontmatter.
- Registrar solo nombre de escritura, puntos de código, líneas distintas y estado de truncamiento (máximo 256 líneas por escritura). No persistir glifos, superficies, excerpts, offsets ni contenido de línea.
- Guardar estos datos únicamente en el manifiesto/índice privado DATA-185. No añadirlos a stdout, GitHub Step Summary, artefactos públicos ni informes por fuente.
- Mantener compatibilidad con workspaces antiguos sin `sourceFitLineCandidates`.
- Las advertencias de escritura requieren cotejo con facsímil/página/folio; no eliminar ni transliterar automáticamente caracteres.
- Ficha: [DATA-186](docs/DATA_186_PRIVACY_SAFE_SOURCE_FIT_DIAGNOSTICS.md); implementación en `findUnexpectedScriptLineCandidates()`.
- CI DATA-189: DATA-185 #47478866184 y Área 2→3 #47478866149 terminaron success; la transversal #47478866206 falló solo en una prueba independiente de Área 1 (`language-morphology.test.mjs:413`, `lemma` indefinido). Builds de las tres áreas y suites de Áreas 2/3 pasaron. La adquisición real se omitió en evento PR; ejecutar en un entorno privado antes de usar nuevas líneas para revisión facsimilar.

## DATA-186 — tratamiento de escrituras inesperadas en fuentes (5 de diciembre de 2026)

- Toda nueva escritura inesperada detectada por DATA-185 debe añadirse a la cola de revisión con run de origen, escritura y conteo; nunca ocultarla ni convertirla en una corrección automática.
- Conservar el texto adquirido sin cambios mientras no exista cotejo con la edición, página o folio exactos. No eliminar, transliterar ni sustituir caracteres para forzar `scriptFit=consistent`.
- Para Tomóchic, la repetición #47477483147 registra también un único punto de código tailandés. Localizarlo antes de registrar un número de línea o una conclusión editorial.
- La cola y la ficha DATA-186 deben permanecer sin superficies, excerpts ni texto fuente; los resultados no promueven gates ni prueban idioma nativo.

## DATA-188 — requisito de adquisición HTTP acotada (5 de diciembre de 2026)

- Toda respuesta remota de DATA-185 debe pasar por `readResponseBodyBounded()`; no sustituirla por `response.arrayBuffer()` ni leer cuerpos sin límite antes de validar tamaño.
- Mantener los máximos independientes de manifiesto, licencia y texto fuente. Comprobar `Content-Length` cuando esté presente, pero verificar también el total real de bytes leídos.
- Cancelar la transferencia tan pronto como el cuerpo supere el presupuesto. Decodificar UTF-8 y calcular SHA-256 solo después de completar la lectura acotada.
- Las regresiones deben cubrir tanto un tamaño declarado excesivo como un cuerpo chunked que no proporcione un `Content-Length` útil.
- La suite de Área 2 en #47477989496 pasó y Área 2→3 #47477989452 terminó success. La transversal #47477989469 falló en Área 1 (`language-morphology.test.mjs:413`, `lemma` indefinido); no atribuirlo a DATA-188. Registrar por separado CI específica de Área 2 y CI transversal.
- Ficha y próximos pasos: [DATA-185/188](docs/DATA_185_AUTHORIZED_DEVELOPMENT_CORPUS_ACQUISITION.md); bitácora e índice operativo deben mantenerse sincronizados.

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Esta área no espera el cierre de RUNTIME-30 para iniciar/continuar DATA-30, y el gate DATA-30 no puede ordenar a Área 3 que detenga su desarrollo independiente. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, no el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Cualquier mandato histórico que diga “solo después de la puerta RUNTIME-30” o “primero DATA-30 y después comprensión” queda sustituido como regla de inicio. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

> **REGLA OPERATIVA TRANSVERSAL VIGENTE — 2026-12-04:** DATA-30 trabaja simultáneamente con RUNTIME-30 y COMPRENSIÓN-30. No esperar al cierre de Área 1 ni ordenar a Área 3 que espere al cierre de DATA-30. Los gates miden aceptación y evidencia, no autorizan el inicio de otras áreas. Las entradas upstream faltantes limitan solo integraciones concretas; continuar tareas independientes. Esta regla prevalece sobre cualquier mandato secuencial histórico que permanezca en esta bitácora.

# DIRECTIVA OPERATIVA VIGENTE DATA-30 — originales propios y materiales externos licenciados

**Política vigente desde el 4 de diciembre de 2026:** prevalecen `../PROJECT_PERMISSIONS.md`, `../AGENTS.md` y [DATA-159 — autorización de materiales lingüísticos externos licenciados](docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md). Los bloques de política histórica que permanezcan en registros anteriores no restringen esta autorización vigente.

## Vías de datos que deben mantenerse separadas

### A. Material externo licenciado para el desarrollo real

El propietario autorizó buscar, adquirir, descargar, almacenar, preparar y utilizar materiales lingüísticos externos en desarrollo, entrenamiento y evaluación, y en el producto cuando corresponda, siempre que la licencia, el dominio público o el permiso del titular cubra cada operación concreta. Revisar por fuente y, cuando proceda, por obra, edición, traducción, transcripción/OCR, anotación y compilación; comprobar jurisdicción, atribución, términos de acceso y privacidad. Si una condición no está clara, poner ese recurso en espera y continuar con otra fuente válida.

Los datos externos se conservan con sus propias licencias, procedencia, versiones, hashes, transformaciones, finalidades y particiones. Nunca se etiquetan como escritos originales del proyecto, autoría humana propia ni gold. Cada importador necesita controles técnicos y un manifiesto adaptado a la fuente; la autorización general no permite omitir esas comprobaciones ni eludir restricciones del proveedor.

La vía Wikisource de DATA-148 está habilitada solo mediante `external-training-sources/registry.json` y revisión por obra/jurisdicción. DATA-182 añade el pin obligatorio de pageId, revisionId y licencia de transcripción. Los pipelines genéricos antiguos pueden continuar bloqueados mientras no tengan guardas y manifiestos compatibles; ese bloqueo técnico no equivale a una prohibición general del propietario.

### B. Escritos humanos originales propios — DATA-30

Solo los escritos realmente creados por autores del proyecto, con autoría, derechos, privacidad, tag exacto, declaración firmada y revisiones requeridas, pueden recorrer el intake propio. Seguir DATA-178, DATA-179 y DATA-180. No inventar autores, titulares, claves confiables, firmas ni aprobaciones. Las obras externas licenciadas nunca se introducen en el intake como si fueran originales del proyecto.

### C. Corpus privado externo PD/CC0 de prueba — DATA-163

DATA-163 es una excepción separada y limitada a pruebas técnicas privadas de adquisición y observación. Sus textos se mantienen en `2/.private-human-test-corpus/`, ignorados por Git, y no se usan en entrenamiento, producto, runtime, gold, distribución ni intake propio. Sus resultados no aumentan la cobertura DATA-30. No ampliar esta excepción por analogía: cada finalidad externa adicional se rige por PROJECT_PERMISSIONS y DATA-159, con su propio manifiesto y controles.

**Regla de prioridad:** adquirir y preparar datos reales lícitos en paralelo con el desarrollo de RUNTIME-30 y COMPRENSIÓN-30, sin mezclar corpus externos, originales asistidos por IA, originales humanos propios y anotaciones externas. G-DATA-30/G-EXTRACT-30 son criterios de aceptación de Área 2 y de disponibilidad de entradas reales; no bloquean el desarrollo de COMPRENSIÓN-30.

## DATA-182 — pin de revisión y licencia para Wikisource (4 de diciembre de 2026)

- Extractor 0.3.0: cada manifiesto fija pageId, revisionId y licencia de transcripción esperados; cualquier deriva bloquea antes de recuperar HTML.
- El JSONL privado conserva los valores revisados y el estado `exact-match`.
- Las pruebas cubren divergencia de identidad de página, revisión y licencia de transcripción.
- Ficha: [DATA-182](docs/DATA_182_WIKISOURCE_REVIEWED_REVISION_PINNING.md).

---

## DATA-183 — PleIAs Common Corpus y lectura Parquet acotada (4-5 de diciembre de 2026)

- El inventario del snapshot fijado se obtuvo siguiendo 201 páginas de árbol: 10.000 archivos Parquet, 4.489.486.652.558 bytes, 10 directorios de 1.000 archivos. No interpretar esos ficheros como documentos ni como cobertura lingüística.
- El visor `/rows` se bloquea con HTTP 422 por escaneo de un row group de 808.219.040 bytes frente a un límite de 300.000.000; no reintentar ni contabilizar contenido desde esa vista.
- El inspector `scripts/inspect-pleias-pinned-parquet-shard.mjs` comprueba el commit del Hub, tamaño y LFS OID de un shard y lee solo el pie Parquet con rangos HTTP 206. Presupuesto: 8 MiB por rango, 32 MiB total, 128 peticiones.
- Esta etapa obtiene esquema/grupos de filas, no registros ni textos. El shard completo no se descarga y no se añade cobertura DATA-30. El lector de filas solo se desarrolla después de verificar integridad completa y límites de memoria.
- Workflow: `Area 2 — PleIAs Common Corpus source layout inspection`; prueba/comando: `npm --prefix 2 run verify:pleias-common-corpus` y `npm --prefix 2 run inspect:pleias-shard-footer`.
- Ficha: [DATA-183](docs/DATA_183_PLEIAS_COMMON_CORPUS_SOURCE_SPECIFIC_INTAKE.md).

---

## DATA-163 — excepción limitada para pruebas humanas PD/CC0 (4 de diciembre de 2026)

El propietario autorizó buscar, descargar y utilizar textos humanos reales de dominio público o CC0 **solo para pruebas técnicas privadas** de adquisición y observación en Área 2. Esta es una excepción limitada para obras cuya situación jurídica se verifique individualmente en la obra, edición y transcripción/OCR, además de la jurisdicción y los términos de acceso.

- Staging exclusivo: `2/.private-human-test-corpus/`, ignorado por Git.
- Auditor aislado: `npm --prefix 2 run audit:human-test-corpus -- --workspace 2/.private-human-test-corpus`.
- No usar en entrenamiento, ajuste, producto, runtime, corpus gold, distribución, redistribución ni intake `author-owned`.
- No desactivar hard-stops ni ejecutar pipelines históricos de Tatoeba, Common Voice o entrenamiento/ingesta externa.
- No contar obras externas como escritos del proyecto ni como corpus humano propio para DATA-30.
- La excepción no cambia G-DATA-30, G-EXTRACT-30 ni desbloquea COMPRENSIÓN-30.
- Leer `docs/DATA_163_OWNER_AUTHORIZED_PD_CC0_HUMAN_TEST_CORPUS.md` antes de adquirir o procesar cada obra.

El manifiesto documenta autoría humana, derechos separados de obra/edición/transcripción, jurisdicción, idioma original y revisión exacta de variante cuando corresponda. El auditor comprueba declaraciones, bytes, SHA-256 y extracción, pero no autentica identidad ni competencia jurídica o lingüística del revisor.

Esta ficha solo autoriza el recorrido privado y test-only de DATA-163. Las adquisiciones externas destinadas a desarrollo, entrenamiento o evaluación se rigen por separado por PROJECT_PERMISSIONS.md, AGENTS.md y DATA-159; no heredan el límite test-only de esta ficha y tampoco se mezclan con DATA-30 propio.

---
## DATA-161 — validar conservación de evidencia CJK antes de revisar candidatos

- La cola `scripts/build-cjk-residual-review-queue.mjs` exige el bloque `byTag` y que documentos, train, holdout y parciales sumados por tags coincidan exactamente con cada idioma base.
- Para superficies visibles en ambos niveles, cada canal y métrica de evidencia por tag debe ser menor o igual que el agregado del mismo idioma/canal.
- No completar datos ausentes ni reconstruir candidatos truncados por top-N. La revisión humana nativa sigue pendiente; no hay inserción automática al léxico.
- Pruebas: `tests/cjk-residual-candidate-review-queue.test.mjs`; ficha: [DATA-161](docs/DATA_161_CJK_TAG_PARTITION_CONSERVATION.md).

---


## DATA-153 — adquisición Tatoeba CC0 y perfil auxiliar provisional (4 de diciembre de 2026)

- Informe reproducible: `docs/DATA_153_TATOEBA_CC0_AUXILIARY_ACQUISITION_2026-12-04.md`.
- Workflow real #47256618418 completado: export oficial Tatoeba CC0, 86.952 documentos aceptados / 475.361 rechazados, 20/30 idiomas base representados y cero documentos con tag regional explícito.
- Solo se generaron 5 perfiles puntuables (`bn`, `en`, `fr`, `ru`, `uk`); 15 idiomas quedaron con volumen insuficiente y 10 no tuvieron documentos. El holdout interno provisional (98,3586% top-1) procede del mismo export y no es gold ni validación independiente.
- Artefacto #15805571372: informe agregado y perfil derivado, SHA-256 verificado, retención 90 días hasta el 4 de marzo de 2027. No contiene frases fuente ni el JSONL preparado.
- Tatoeba sigue siendo corpus externo auxiliar; no se mezcla con originales, no entra al runtime y no altera DATA-30/G-DATA-30/G-EXTRACT-30 o COMPRENSIÓN-30.

---

## DATA-150 — seguimiento exacto de recepción humana por 97 tags (4 de diciembre de 2026)

- PR #314 integrada en `main` mediante commit `a9bb4297948d2b5eb3d3028e408d8e88195905b9`.
- La cola `scripts/report-human-acquisition-queue.mjs` valida 97 tags únicos × 2 familias (literatura y diálogo) = 194 slots, sin duplicados y con conciliación obligatoria de métricas.
- `tagProgress` informa cada tag exacto; `languageProgress` resume los 30 idiomas base. `--format tag-csv` genera 97 filas agregadas y conserva el CSV anterior de 194 filas.
- Estado de la ejecución auditada: 0/194 documentos humanos recibidos; 194/194 pendientes. El informe no crea documentos, titulares, revisores o firmas ni expone manuscritos, IDs, hashes, rutas o identidades.
- Ficha: `docs/DATA_150_EXACT_TAG_HUMAN_INTAKE_PROGRESS.md`. No modifica DATA-30 ni habilita gates.

---

## DATA-151/152 — Wikisource exacto por tag y matriz externa 30/97 (4 de diciembre de 2026)

- Importador actual: `scripts/prepare-wikisource-training-corpus.mjs` (extractor 0.3.0, DATA-182). Admite los 97 tags del catálogo, fija pageId/revisionId/licencia de transcripción y exige `sourceEdition` explícita.
- Cualquier tag regional requiere `variantReview` por obra con tag coincidente, método `human-native-language-review`, revisor, fecha y evidencia HTTPS. El sistema conserva la atestación, pero no autentica al revisor ni su competencia.
- La revisión de derechos por obra/jurisdicción y las licencias separadas de obra/transcripción de DATA-148 siguen siendo obligatorias.
- El auditor `scripts/audit-external-training-coverage.mjs` consume solo JSONL privado de Wikisource y valida SHA-256 real, fuente/edición, pageId/revisionId, derechos/licencias, tags exactos y atestación regional; añade métricas por idioma y por tag en la matriz 30/97.
- El informe solo muestra conteos y estados; no revela texto, IDs, hashes ni rutas privadas. Wikisource sigue siendo entrenamiento auxiliar y nunca modifica DATA-30, G-DATA-30, G-EXTRACT-30 o COMPRENSIÓN-30.
- Pruebas de fixtures no prueban adquisición real. Sin manifiesto legítimo de obras revisadas y ejecución en un equipo conectado, la cobertura Wikisource real debe seguir en 0 documentos y 97 tags pendientes.
- Ficha: `docs/DATA_151_152_WIKISOURCE_EXACT_TAG_COVERAGE.md`; ficha base DATA-148 actualizada.

---

## DATA-149 — cola accionable de recepción humana (4 de diciembre de 2026)

- Exportador: `scripts/report-human-acquisition-queue.mjs`; comando `npm run report:human-acquisition-queue`.
- Deriva una cola JSON/CSV del preflight privado con 194 slots (97 tags × literatura/diálogo), estado por slot, avance por idioma y siguiente acción.
- Cada slot conserva el mínimo estructural vigente: tres originales, tres fuentes independientes, dos titulares internos, dos géneros y particiones development/validation/test.
- La salida omite texto, IDs, hashes, rutas privadas, identidades de autores y revisores.
- No fabrica asignaciones, autores, obras, revisiones ni firmas. No convierte suplementos IA o textos externos en originales humanos.
- Estados `not-received`, `partial`, `blocked`, `pending-human-review` y `pending-signature-verification` conservan acciones diferentes; la exportación no cambia ningún estado.
- El workflow de Área 2→3 publica un CSV agregado como artefacto de CI con retención de 30 días después de un preflight válido; no se suben manuscritos.
- G-DATA-30/G-EXTRACT-30 siguen bloqueados; COMPRENSIÓN-30 no se habilita.

---

## DATA-148 — adquisición externa auxiliar Wikisource con revisión por obra (4 de diciembre de 2026)

- Ficha: `docs/DATA_148_WIKISOURCE_EXTERNAL_ACQUISITION.md`; importador: `scripts/prepare-wikisource-training-corpus.mjs`.
- Descarga la revisión exacta por `/revision/{revisionId}/html`; conserva pageId, revisionId, timestamp y SHA-256.
- Separa los derechos de la obra subyacente (solo `public-domain` o `cc0-1.0`) de la licencia de transcripción declarada por la API (CC0/CC BY/CC BY-SA reconocidas).
- Exige evidencia HTTPS de la obra, revisión humana por jurisdicción y referencias; el programa no autentica al revisor ni certifica la situación jurídica.
- Escribe solo en `.private-training-corpus/wikimedia-wikisource/`; la CLI no acepta rutas de salida arbitrarias.
- Admite los 97 tags exactos solo cuando el manifiesto declara `languageTag` y `sourceEdition`. Cada tag regional exige `variantReview` humana independiente por obra/tag; no se infiere una variante desde el texto base.
- El corpus sigue siendo externo y auxiliar; no altera `original-written-*`, DATA-30, G-DATA-30 o G-EXTRACT-30. COMPRENSIÓN-30 permanece bloqueada.
- La descarga de obras reales requiere manifiesto con revisión de derechos y ejecución en un entorno conectado; las pruebas de fixture no equivalen a importación real.

---

## DATA-137 — candidatos de segmentación ICU en adquisición CJK (3 de diciembre de 2026)

- `src/source-text-units.ts` expone `icuWordSegments` e `icuWordCandidates` en un canal auxiliar separado, con estado `not-applicable/complete/partial/unavailable` y locale resuelto.
- El canal auxiliar solo se calcula para zh/ja/th y solo sobre el prefijo procesado. Cada span conserva offsets UTF-16 y se comprueba contra `text.slice(start,end)`.
- `units`, `wordCandidates` y `unresolvedRuns` permanecen intactos. Los candidatos ICU no se consideran palabras confirmadas ni se agregan al léxico automáticamente.
- `scripts/audit-cjk-residual-patterns.mjs` y `scripts/mine-cjk-residual-candidates.mjs` reutilizan los mismos spans de adquisición en lugar de volver a segmentar cada documento.
- La CLI directa muestra solo conteos/estado/locale; no publica superficies. Pruebas: `tests/source-text-units.test.mjs`, `tests/cjk-residual-candidate-miner.test.mjs` y `tests/observe-source-text-cli.test.mjs`.

**Límite:** `Intl.Segmenter` depende de la versión ICU del runtime. Es una propuesta reproducible dentro de la misma ejecución, no un diccionario, análisis morfológico, revisión nativa ni certificación gold. G-DATA-30/G-EXTRACT-30 no se alteran; COMPRENSIÓN-30 permanece bloqueada.

---

## DATA-135 — exposición de evidencia ortográfica en adquisición directa (3 de diciembre de 2026)

- Ficha: `docs/DATA_135_ORTHOGRAPHIC_EVIDENCE_ACQUISITION_30_97.md`.
- `scripts/observe-source-text.mjs` expone en `signals.orthographicEvidence` la señal DATA-133 ya integrada, incluido el estado parcial y el prefijo UTF-16 evaluado.
- `scripts/audit-owned-written-corpus.mjs --acquire` agrega modos/estados y contadores sin texto por idioma base y tag exacto.
- Pruebas: `tests/observe-source-text-cli.test.mjs` y `tests/audit-owned-written-corpus.test.mjs`.
- No es detección de idioma ni validación nativa; no modifica DATA-30, los gates ni el orden Fase 1→Fase 2.

---

## DATA-131 — integridad literal de unidades y spans (3 de diciembre de 2026)

- Rama basada directamente en main para evitar conflictos de README con la matriz externa DATA-130/#199: area2/data131-source-unit-integrity-audit-20261203-mainline.
- Código: scripts/audit-source-unit-integrity.mjs; pruebas: tests/audit-source-unit-integrity.test.mjs; comando: npm run audit:source-unit-integrity; ficha: docs/DATA_131_SOURCE_UNIT_INTEGRITY_AUDIT.md.
- Verifica spans UTF-16 contiguos, superficies literales, reconstrucción exacta, ordinales, contadores y listas derivadas del observador en los escritos originales. No modifica corpus ni léxicos; el informe agregado excluye texto, IDs y hashes.
- La revisión anterior del mismo código/pruebas pasó Área 2→3 #47205421433 (Área 2 1.172/1.172; inventario 30/30 idiomas y 97/97 tags; 0 documentos inválidos; Área 3 2.487/2.487; integración 16/16) y transversal #47205421613 (Área 1 2.111/2.111, Área 2 1.172/1.172, Área 3 2.487/2.487, integración 23/23). Esta rama limpia debe repetir los workflows antes de integrar.
- Se mantiene fuera del README para no interferir con la edición paralela DATA-130. Esta ficha se referencia aquí y en PLAN_DE_TRABAJO.md.
- Límite: integridad mecánica no certifica naturalidad, gramática, semántica, revisión nativa ni corpus gold. No cambia G-DATA-30/G-EXTRACT-30 ni desbloquea COMPRENSIÓN-30.

---

## DATA-130 — matriz de cobertura externa 30/97 integrada (3 de diciembre de 2026)

- PR #205 fusionada en `main`, commit `8fc8ec35246570558665da8659be1ba37b9eb7c3`.
- El auditor `scripts/audit-external-training-coverage.mjs` expone `sourceCoverageMatrix`: 30 filas por idioma base y 97 filas por tag exacto.
- Tatoeba: cuenta documentos/frases solo al nivel de idioma base; los campos de tag regional quedan `null` porque el export no distingue variantes regionales.
- Common Voice: separa evidencia de página individual, listado de catálogo y recibo local de importación; la evidencia de catálogo no es ingestión.
- PleIAs Common Corpus: solo muestra conteos por tag después de validar un reporte privado de preparación; sin recibo, los contadores exactos permanecen en cero.
- Candidatos no equivalentes (por ejemplo, Korean Test 25.0) aparecen excluidos; no incrementan cobertura v27 ni conteos importados.
- Tests en `tests/external-training-coverage-audit.test.mjs`: 30/97 filas, `en` vs `en-US`, `no` vs `nb-NO`, `th` publicado no importado y candidato `ko` v25 excluido.
- CI: Área 2→3 #47205392116 y transversal #47205392139, ambas `success`. El resultado global sigue `incomplete`; 3 fuentes auxiliares catalogadas no equivalen a cobertura completa 30/97.
- Ficha: `docs/DATA_130_EXTERNAL_SOURCE_COVERAGE_MATRIX_30_97.md`; enlace desde `README.md`.
- No modifica DATA-30 principal, gates G-DATA-30/G-EXTRACT-30, ni habilita COMPRENSIÓN-30.

---
## DATA-129 — adquisición desglosada y reconciliada en los 97 tags (3 de diciembre de 2026)

- PR #191 integrada en `main`; commit `9bcd77eba2e78d8146799ddce639e5029ef5a186`.
- El test `2/tests/written-corpus-30.test.mjs` emite `variantBreakdown` para los 97 tags exactos usando el informe real de `prepareWrittenCorpus30()` y sus resultados de `acquireSourceText()`.
- Por tag: documentos, completos/parciales, puntos de código, grafemas, unidades, corridas/grafemas/puntos de código no resueltos, tasa por 1.000, candidatos de oración y discrepancias de escritura/dirección.
- Aserciones: 97 tags únicos en orden del catálogo; 20 documentos completos por tag; cero parciales; sumas por tag iguales a 1.940 documentos y a los totales globales de puntos de código, grafemas y residuos. La salida no incluye texto ni IDs.
- JSON actualizado: `reports/data30-acquisition-ci-2026-12-03.json`; tabla completa: `docs/DATA_128_DATA30_ACQUISITION_CI_SNAPSHOT_2026-12-03.md`; índice en `README.md`.
- CI HEAD probado: Área 2→3 #47202122986 y transversal #47202122995, ambas `success`. Área 2: 1.167/1.167; Área 3: 2.455/2.455; integración 2→3: 16/16; integración transversal: 23/23.
- Resultado actual: 1.940/1.940 completos, 0 parciales, 21.834 grafemas no resueltos en 13 tags (9 zh, 2 ja, 2 th). Los otros 84 tags presentan cero residuos detectados por este algoritmo. Revisar esos residuos de CJK/Thai; cero residuo no certifica gramática/naturalidad ni calidad nativa.
- DATA-129 no cierra G-DATA-30/G-EXTRACT-30, no certifica corpus gold y no inicia COMPRENSIÓN-30. La obtención/importación externa real sigue pendiente de archivos y recibos por tag.

---
## DATA-127 / DATA-128 — tercer cambio y snapshot DATA-30 verificado (3 de diciembre de 2026)

### DATA-127 — candidatos externos no equivalentes explícitamente excluidos

- PR #188, commit integrado `53bbaa9bf866c452e5b399bf648b3b3151947fe8`.
- `scripts/audit-external-training-coverage.mjs` expone `excludedNonEquivalentCandidates` y su recuento por separado del inventario de locales v27.
- Valida tag relacionado, versión distinta de v27.0, exclusión explícita, URL HTTPS del catálogo oficial y ausencia de duplicados. Un candidato de otra versión no acredita una locale publicada ni un archivo importado.
- Prueba adicional: versión v27 mal declarada, exclusión no explícita y dominio de catálogo no válido son rechazados.
- Ficha DATA-126/127 y enlace al README actualizados.
- CI HEAD final: Área 2→3 #47200779548 y transversal #47200779508, ambas `success`; build de áreas 1/2/3, auditoría de paquetes, verificación de muestras, ingesta, suites e integración.

### DATA-128 — snapshot reproducible de adquisición de los 1.940 escritos DATA-30

- Ficha: `docs/DATA_128_DATA30_ACQUISITION_CI_SNAPSHOT_2026-12-03.md`; JSON privado/agregado: `reports/data30-acquisition-ci-2026-12-03.json`.
- Fuente del snapshot: salida `DATA-30_ACQUISITION_SUMMARY` de la prueba `los 1940 escritos atraviesan el observador integrado sin filtrar el texto fuente`, en el job #144591485356 del workflow Área 2→3 #47200779548 (HEAD probado de PR #188). El informe no contiene texto fuente ni IDs de documentos.
- DATA-30 principal observado: 1.940 documentos (600 base + 1.340 regionales), 1.940 textos únicos, 1.940 completos, 0 parciales, 30 idiomas/97 tags, 0 mismatch de escritura y 0 de dirección.
- Señales de adquisición: 539.444 puntos de código, 516.411 grafemas, 185.592 unidades de texto, 2.910 párrafos, 8.073 candidatos de oración y 21.834 grafemas no resueltos (42,28 por 1.000).
- Residuos: `zh` 13.138; `ja` 2.943; `th` 5.753. Tags con mayor tasa: `th-TH` 767,31/1.000; `th` 760,31/1.000; `zh-Hant-HK` 732,05/1.000. Mantener abierta la revisión/segmentación de esos idiomas.
- CI Área 2→3: Área 2 1.167/1.167 pruebas, Área 3 2.453/2.453, integración 2→3 16/16; el audit `audit:assistant-corpus`, compilación, paquetes de 30 idiomas, muestras e ingesta terminaron `success`. Transversal #47200779508 `success`.
- Interpretación: la adquisición estructural está completa en el recorrido observado, pero los grafemas no resueltos y la ausencia de certificación humana/lingüística impiden cerrar automáticamente G-DATA-30/G-EXTRACT-30. No declarar calidad nativa, comprensión semántica, gold ni elegibilidad de producto. COMPRENSIÓN-30 sigue bloqueada.

---
## DATA-125 / DATA-126 — mejoras integradas y verificadas (3 de diciembre de 2026)

Estas dos mejoras se integraron en `main` mediante squash y CI completa exitosa. Son diagnósticos de adquisición/calidad y de procedencia de fuentes; no cierran gates DATA-30 ni alteran el corpus principal.

### DATA-125 — taxonomía agregada por idioma y tag

- PR #187; commit integrado `6f4275cf40d208c7993b96ded3310680d4f95003`.
- `scripts/audit-original-written-quality.mjs` emite `contentTaxonomy.byBaseLanguage` y `contentTaxonomy.byTag`: cuenta las etiquetas exactas `family`/`genre` declaradas por el preparador, conserva tags vacíos y ordena de forma determinista.
- `tests/original-written-genre-coverage.test.mjs` verifica agregación, tags vacíos, orden y privacidad. La salida no contiene textos, IDs de documentos/fuentes ni hashes individuales.
- Ficha: `docs/DATA_125_PER_TAG_GENRE_COVERAGE.md`; índice en `README.md`.
- CI del HEAD final: integración transversal #47199556241 y Área 2→3 #47199556251, ambas `success`.
- Validación limitada: las etiquetas son metadatos declarados, no prueban que el texto corresponda al género ni su naturalidad. Las pruebas de fixtures no sustituyen la ejecución del auditor sobre el inventario local completo. Comando para ejecutar esa auditoría: `npm --prefix 2 run audit:original-writing-quality`.

### DATA-126 — evidencia de publicación Common Voice v27 separada de importación

- PR #185; commit integrado `a20ad8dc1bcd42dc904a44c6de64ca6a3771bab9`.
- `scripts/audit-external-training-coverage.mjs` valida y resume el snapshot del catálogo por tag exacto, distinguiendo página individual del dataset y mera entrada de listado.
- Evidencia registrada: `th` dispone de página individual; `nb-NO` y `nn-NO` figuran como listados oficiales asociados a la base `no`. No se transfieren a tags base/regionales distintos.
- Un listado o una página publicada no cuenta como archivo descargado ni como frase importada. Estado Common Voice local permanece en 0 documentos importados; 30 idiomas/97 tags siguen pendientes de archivos y recibos de licencia/importación.
- Ficha: `docs/DATA_126_COMMON_VOICE_27_RELEASE_AVAILABILITY.md`; prueba: `tests/external-training-release-discovery.test.mjs`; registro: `data/external-training-sources/registry.json`; enlace en `README.md`.
- CI del HEAD final corregido: integración transversal #47199707407 y Área 2→3 #47199707410, ambas `success`.

### Continuidad obligatoria

- No marcar 30/30 ni 97/97 de Common Voice. La disponibilidad pública parcial no sustituye descarga e ingesta local.
- No convertir corpus asistido por IA en corpus humano certificado o gold, ni adelantar COMPRENSIÓN-30.
- DATA-125/126 no modifican G-DATA-30, G-EXTRACT-30, el corpus DATA-30 ni el intake de producto.

---
# PRIORIDAD ACTIVA — adquisición y preparación medida de escritos en 30 idiomas y 97 tags (3 de diciembre de 2026)

## DATA-114 — cola CJK con evidencia independiente por tag integrada (3 de diciembre de 2026)

DATA-114 está integrado en `main` mediante PR #113; commit `be26e85ad022cd92d4b40ded335a1d35cf654001`. La PR #112 se cerró como propuesta sustituida al actualizar la rama sobre el `main` más reciente.

- Minería real: 13 tags/415 documentos; zh 283 (233 train/50 holdout), ja 66 (58/8), th 66 (46/20); total 337 train/78 holdout.
- El agregado por idioma base produce 43 candidatos n-grama y 179 ICU whole-word. Al aplicar mínimos independientemente por tag, las sumas bajan a 16 y 21, respectivamente. Son canales y recuentos separados, no candidatos únicos combinados.
- `mine-cjk-residual-candidates.mjs` conserva `languages` y añade `byTag`; la cola preserva la evidencia y los estados `pending-native-linguistic-review` por variante.
- Área 2→3 #47160757751: `success`; Área 2 1.143/1.143, Área 3 2.303/2.303, integración 16/16.
- Transversal #47160757639: `success`; Área 1 1.965/1.965, Área 2 1.143/1.143, Área 3 2.303/2.303, integración 23/23.
- Informe agregado sin superficies ni IDs: `reports/data114-cjk-candidate-review-by-tag-ci.json`; ficha: `docs/DATA_114_CJK_REVIEW_EVIDENCE_BY_VARIANT_TAG.md`.

No hay promoción automática al léxico; aprobaciones = 0. La recurrencia regional no demuestra validez lingüística. Se mantienen 0/30 G-DATA-30 y 0/30 G-EXTRACT-30; los escritos de origen siguen siendo asistidos por IA, no humanos certificados ni gold.


## DATA-113 — diagnóstico regional y CJK integrado en main (3 de diciembre de 2026)

DATA-113 está integrado mediante PR #111, commit `b92484b9c6e6f4e5f48a9c8ff2c82fe047d592b5`. La auditoría real de `main` pasó sobre 2.989 escritos y las 97 filas `acquisition.byTag` conciliaron exactamente con el inventario. Resultado: 2.989/2.989 completos, 0 parciales, 0 discrepancias de escritura/dirección; 973.074 puntos de código, 930.195 grafemas, 329.996 unidades y 46.124 grafemas no resueltos.

- Cobertura de variante: 248 documentos con reglas específicas del proyecto (ocho tags chinos), 2.741 con reglas del idioma base, 0 sin cobertura declarada.
- Estados agregados: 243 `consistent`, 5 `unverifiable`, 969 `not-applicable`, 1.772 `not-profiled`, 0 `mismatch`, 0 `mixed`, 0 `unavailable`. Las variantes sin reglas regionales propias no se cuentan como errores.
- En los ocho tags chinos perfilados hubo 1.832 marcadores observados, todos coincidentes y 0 contrarios; cinco documentos no tenían marcadores discriminantes suficientes.
- CJK: 13 tags, 415 documentos; residuos totales 46.124 (zh 26.168, ja 6.746, th 13.210), con métricas individualizadas por tag y offsets exactos.
- Área 2→3 #47156935344 y transversal #47156935560: ambos `success`; Área 2 1.142/1.142, Área 3 2.303/2.303, Área 1 1.959/1.959; integraciones 16/16 y 23/23.
- Informe: `reports/data113-variant-and-cjk-by-tag-ci.json`; ficha técnica: `docs/DATA_113_VARIANT_AND_CJK_TAG_DIAGNOSTICS.md`.

Privacidad: los informes agregados no incluyen textos, superficies CJK, IDs ni hashes; no hay inserción automática de candidatos al léxico. Los diagnósticos CJK no demuestran errores lingüísticos ni morfología correcta. El corpus propio sigue siendo asistido por IA, no humano certificado ni gold. No cambia las puertas DATA-30.

## DATA-112 — auditoría de adquisición por tag integrada (3 de diciembre de 2026)

DATA-112 amplía `audit-owned-written-corpus.mjs` con `acquisition.byTag`: una fila por cada uno de los 97 tags, incluidos los que no tienen documentos, con documentos completos/parciales, puntos de código, grafemas, unidades, grafemas no resueltos y discrepancias de escritura/dirección. La prueba `owned-written-corpus-by-tag.test.mjs` separa `en`, `en-US` y `es`, verifica agregación, estados parciales y privacidad.

- PR #110 integrada en `main`; commit `747cbfa47ba903029b964e9d43fd6a4beb23ffbf`.
- Área 2→3 #47152544617: `success`; Área 2 1.142/1.142, Área 3 2.303/2.303 e integración 16/16.
- Transversal #47152544658: `success`; Área 2 1.142/1.142, Área 3 2.303/2.303 e integración 23/23.
- La regresión DATA-112 pasó en ambas suites. Para obtener métricas reales `byTag` de todo el inventario, ejecutar después `npm --prefix 2 run audit:owned-written-corpus:acquire`; no confundir la fixture CI con una nueva auditoría completa de los 2.989 documentos.

No modifica DATA-30, el léxico, las puertas de aceptación ni el contenido fuente.

## DATA-107 — integrado en main (3 de diciembre de 2026)

DATA-107 añade 30 notas originales de infraestructura hídrica, una por idioma/tag base, en tres párrafos por documento. Es escritura original asistida por IA, no traducción de una semilla común, no escritura humana certificada, no gold y no revisión nativa. Este lote cubre 30 tags base; **no** cubre ni simula las 67 variantes regionales.

- **Adquisición ejecutable:** 30/30 documentos completos mediante `acquireSourceText`, 0 parciales, 0 discrepancias de escritura/script y 0 de dirección.
- **Unicidad y deduplicación:** 30 IDs de documento, 30 IDs de fuente y 30 textos únicos; comparación exacta satisfactoria contra los 2.959 documentos previos de la rama.
- **Señales de contenido:** 19.834 puntos de código, 18.906 grafemas y 6.661 unidades de texto.
- **Residuos de segmentación:** 656 grafemas no resueltos (zh 163, ja 172, th 321). Son señales del segmentador, no una medida de errores lingüísticos ni de comprensión; deben permanecer visibles y no insertarse automáticamente en el léxico.
- **Minería CJK:** 415 documentos (zh 283, ja 66, th 66), partición por documento: entrenamiento 337 / reserva 78. Se detectaron 118 candidatos elegibles (zh 3, ja 11, th 104); revisión manual obligatoria, con cautela especial para fragmentos tailandeses solapados. Inserción automática desactivada.
- **CI:** Área 2 → Área 3 #47081647060, `success`; integración transversal Áreas 1/2/3 #47081647017, `success`; ambos sobre HEAD `bb12bc43d602ba702c54e189e2726a7ee265fad0`.
- **Archivos:** `data/original-written-water-infrastructure-fieldnotes-30/water-infrastructure-fieldnotes-data107.jsonl`; preparador `scripts/prepare-original-water-infrastructure-fieldnotes-30.mjs`; comando `npm --prefix 2 run prepare:original-water-infrastructure-fieldnotes-30`.
- **Estado Git:** PR #100 está fusionada en `main` mediante el merge commit `6317569c9e2dd56da1946b52e31d6c7cf7594dff`. El inventario de 2.989 escritos y su auditoría DATA-109 incluyen ya DATA-107; DATA-30 principal sigue separado e intacto en 1.940 documentos. La PR #97 (DATA-106) sigue abierta y no debe modificarse desde esta línea de trabajo.

## Estado confirmado de DATA-105

DATA-105 incorpora 97 relatos originales asistidos por IA, uno por tag del catálogo (30 idiomas base + 67 variantes regionales). El lote atraviesa el preparador real y `acquireSourceText`; se mantiene separado de DATA-30, de corpus externos, de QA y del producto.

- **Adquisición:** 97/97 completos, 0 parciales, 0 discrepancias de script/escritura y 0 de dirección.
- **Unicidad y deduplicación:** 97 IDs de documento, 97 IDs de fuente y 97 textos únicos; deduplicación exacta frente a 2.862 documentos previos.
- **Contenido:** 97 escritos de tres párrafos; 55.740 puntos de código, 53.271 grafemas y 18.228 unidades de texto.
- **Residuos:** 2.274 grafemas no resueltos: zh 1.366, ja 340 y th 568. Son señales de segmentación; no prueban comprensión ni deben forzarse a un léxico.
- **Minería CJK:** 412 documentos (zh 282, ja 65, th 65), partición documental train/holdout, sin inserción automática; revisión humana requerida.
- **Comando reproducible:** `npm --prefix 2 run prepare:original-oral-history-supplement-97`.

## Evidencia CI — distinguir intento fallido de reruns verdes

- **Run inicial #47051966096:** conclusión global `failure` en el paso `Run Folder 2 unit suite`. Los checks específicos de DATA-105 y la minería CJK informaron sus resultados, pero el workflow completo no fue verde: la suite conservaba una expectativa histórica de 399 documentos CJK.
- **Corrección y rerun #47052287520:** `success`; Área 2 1.110/1.110, Área 3 2.303/2.303 e integración 2→3 16/16.
- **Integración transversal #47052287547:** `success`.
- **Confirmación posterior del commit DATA-105 #c6eaa6d:** Área 2→3 #47052547768 y transversal #47052547685, ambos `success`.
- **Última integración de main comprobada en esta reconciliación:** #47057301468, `success`, sobre el commit `7366e12e0cae8458fc7c47c9c2398c330aae7094`; incluyó typecheck/build de Área 2, auditoría de paquetes de 30 idiomas, verificación de muestras base, ingesta local, suite de Área 2, QA y contratos entre áreas. No atribuir ese resultado a commits posteriores de main sin leer sus propios runs.

## Frentes paralelos y bloqueos reales

1. **CJK:** conservar los 2.274 residuos y la separación train/holdout; revisar candidatos manualmente. No insertar palabras automáticamente.
2. **Common Voice v27:** el catálogo confirma 27/30 idiomas base y 29 tags objetivo; faltan por confirmar `ko`, `no` y `th`. Estado: 0 paquetes descargados, 0 archivos locales, 0 frases importadas y 0 modelos. Los conjuntos oficiales se descargan exclusivamente desde Mozilla Data Collective; verificar CC0-1.0 para cada locale. Importar solo `validated_sentences.tsv`, columna `sentence`, de filas `is_used=true` con `clips_count>=1`; excluir audio y metadatos de participantes. Mozilla prohíbe intentar identificar hablantes o re-alojar los datos. Fuentes: https://commonvoice.mozilla.org/en/datasets y https://common-voice.github.io/common-voice-docs/en/datasets/.
   - **Implementación local:** `prepare:common-voice-30` ahora busca exclusivamente `validated_sentences.tsv`, aplica ambos filtros antes de preparar registros y exige un manifiesto local de attestation CC0-1.0 por cada locale encontrado. La implementación no descarga paquetes ni cambia los contadores de cobertura; ver `docs/DATA_78_5_COMMON_VOICE_V27_VALIDATED_SENTENCES_INTAKE.md`.
3. **Tatoeba CC0:** 86.952 registros aceptados en 20/30 idiomas y cinco perfiles auxiliares entrenados; fuente externa privada de entrenamiento, fuera de DATA-30 y del producto.

## Procedencia y orden obligatorio

DATA-105 y los suplementos originales son escritura del proyecto asistida por IA, no escritura humana certificada, no gold y no dialecto revisado por hablantes nativos. La cobertura de adquisición acredita el recorrido técnico, no calidad semántica. Mantener primero adquisición/preparación medible de los 30 idiomas y 97 tags; no adelantar desarrollo de interpretación narrativa ni modificar áreas 1/3 desde esta tarea.

**Cierre de hoy (3 de diciembre de 2026):** integrar solo cambios seguros y comprobados en `2/`; enumerar los resultados por idioma/tag y declarar expresamente cualquier criterio aún pendiente. Está prohibido marcar 100 % o fase terminada sin evidencia.
 
---

## DATA-106 — lote real en PR #97, todavía no integrado (3 de diciembre de 2026)

En la rama `area2/data106-cjk-and-commonvoice-intake` hay 97 registros originales de paisaje sonoro comunitario: 30 tags base + 67 regionales, tres párrafos cada uno. Inspección directa del JSONL: 97 filas, 97 tags/IDs de documento/IDs fuente/textos únicos y 46.337 puntos de código.

- **Adquisición:** #47055885876 success sobre `daac5b54ccce7ed3b0751f3cfcab4cd4f21eef95`: 97/97 completos, 0 parciales, 0 discrepancias de escritura/dirección, deduplicación frente a 2.959 documentos; Área 2 1.117/1.117, Área 3 2.303/2.303 e integración 2→3 16/16. Integración transversal #47055885927 success en el mismo SHA.
- **Revisión posterior de PR #97:** Área 2→3 #47056386936 success; transversal #47056386920 failure únicamente en el paso de suite independiente de Área 1. En el mismo job, build de Áreas 1/2/3, suite Área 2, auditoría QA, suite Área 3 e integración 2→3 pasaron. PR #97 sigue abierta y no fusionada.
- **Señales DATA-106:** 46.337 puntos de código, 44.254 grafemas, 14.854 unidades y 2.011 grafemas no resueltos (zh 1.214, ja 244, th 553). Son métricas de adquisición/segmentación, no comprensión semántica ni naturalidad dialectal.
- **Common Voice v27:** el catálogo confirma 27/30 idiomas base y 29 tags objetivo; faltan por confirmar `ko`, `no` y `th`. Estado: 0 paquetes descargados, 0 archivos locales, 0 frases importadas y 0 modelos. Los conjuntos oficiales se descargan exclusivamente desde Mozilla Data Collective; verificar CC0-1.0 para cada locale. Importar solo `validated_sentences.tsv`, columna `sentence`, de filas `is_used=true` con `clips_count>=1`; excluir audio y metadatos de participantes. Mozilla prohíbe intentar identificar hablantes o re-alojar los datos. Fuentes: https://commonvoice.mozilla.org/en/datasets y https://common-voice.github.io/common-voice-docs/en/datasets/.
- **CJK v3:** la PR propone ampliar la minería con partición documental y sin auto-inserción léxica. No reemplazar el estado de DATA-105 integrado en `main` hasta fusionar la PR #97 y validar su HEAD completo.

DATA-106 es trabajo real medido en una rama paralela, pero no se cuenta dentro del inventario integrado de `main` hasta la fusión. No modificar la rama de PR #97 ni duplicar sus textos desde esta línea de trabajo.

---

# CONTINUIDAD ACTIVA — DATA-103 / DATA-104 / DATA-78.4 (3 de diciembre de 2026)

PR #95: https://github.com/jmpixelapp-jpg/desarrollo/pull/95
Prioridad propietaria: adquisición ejecutable de escritos en 30 idiomas y 97 tags dentro de 2/. No adelantar interpretación narrativa ni modificar otras áreas.

- DATA-103: 30 escritos originales base, 30/30 completos, 0 parciales, 0 mismatch; Área 2 1.104/1.104 y Área 2→3 16/16 en CI #47047072306. Métricas: 21.026 codepoints, 20.077 grafemas, 7.058 unidades, 741 grafemas no resueltos (zh 178, ja 184, th 379).
- DATA-104: 67 escritos regionales, uno por cada tag no base. CI #47048865830 success: 67/67 completos, 0 parciales, 0 discrepancias y deduplicación frente a 2.795 documentos previos; 47.615 puntos de código, 45.643 grafemas y 16.025 unidades. Los residuos (2.072) se concentran en zh 1.546, ja 169 y th 357.
- Minero CJK consume DATA-103 y DATA-104. CI #47048865830 procesó 399 documentos (273 zh, 63 ja, 63 th) con partición documental; 3/9/80 candidatos elegibles. Sin inserción automática al léxico; revisión manual requerida, especialmente para fragmentos tailandeses.
- DATA-78.4: intake real Tatoeba CC0 con 86.952 registros aceptados, 20/30 idiomas con filas y cinco perfiles n-grama auxiliares entrenados. Precisión top-1 98,0827 % únicamente en 8.658 ejemplos holdout de esos cinco perfiles; no es exactitud del motor completo.

Procedencia obligatoria: DATA-103 y DATA-104 son escritos originales asistidos por IA, no textos humanos certificados ni gold. Tatoeba es entrenamiento externo auxiliar, aislado del corpus propio, QA y producto. No elevar gates ni declarar cobertura humana o comprensión semántica.

---
# CONTINUIDAD ACTIVA — DATA-103 y DATA-78.4 (3 de diciembre de 2026)

PR #95: https://github.com/jmpixelapp-jpg/desarrollo/pull/95
Área exclusiva: 2/. La prioridad bloqueante sigue siendo la adquisición y preparación de escritos en los 30 idiomas y 97 tags; no sustituirla por interpretación narrativa.

- DATA-103 incorporó 30 escritos originales, uno por cada idioma base. CI Área 2→3 #47047072306: 30/30 adquisiciones completas, 0 parciales, 0 mismatch de escritura/dirección, 30 IDs/textos únicos y deduplicación contra 2.765 documentos previos. Área 2 1.104/1.104, Área 3 2.303/2.303, integración 16/16.
- Métricas DATA-103: 21.026 puntos de código, 20.077 grafemas, 7.058 unidades y 741 grafemas no resueltos (zh 178, ja 184, th 379). Mantener esos residuos explícitos.
- El minero CJK ahora incluye DATA-103. Su nueva prueba exige 389 documentos CJK (265 zh, 62 ja, 62 th), partición SHA-256 documental y ninguna inserción automática. CI posterior a este cambio sigue pendiente.
- DATA-78.4 registra Tatoeba CC0 real: 86.952 registros aceptados, 20/30 idiomas con datos, cinco perfiles auxiliares entrenados y 98,0827 % top-1 en 8.658 documentos holdout. No mezclar con DATA-30 ni corpus de producto.
- Common Voice v27.0 es el siguiente intake auxiliar CC0, condicionado a la descarga de los archivos desde Mozilla Data Collective y al conteo efectivo de locales.

Regla de honestidad: los escritos propios son asistidos por IA, no texto humano certificado ni gold. Adquisición completa no demuestra comprensión semántica ni naturalidad nativa. No elevar gates ni iniciar interpretación.

---
## DATA-100 — evidencia CI confirmada (3 de diciembre de 2026)

[Área 2→3 #47039131259](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039131259) y [transversal 1→2→3 #47039131296](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039131296): ambos success. Área 2 1.092/1.092; Área 3 2.303/2.303; integración 2→3 16/16. Verificación de muestras base, ingesta y suites de áreas transversales también success. DATA-100 pasa 30/30 adquisición, 0 parciales. Suplemento asistido por IA, no gold ni texto humano certificado; no cambia DATA-30 ni gates.

---

# ORDEN PRIORITARIA DE EJECUCIÓN — CIERRE DE HOY (3 DE DICIEMBRE DE 2026)

**Vence hoy:** 3 de diciembre de 2026, 23:59, zona horaria America/Sao_Paulo.

La tarea principal de esta carpeta es el desarrollo real de DATA-30: obtener, crear cuando sea necesario, incorporar y preparar escritos originales en los 30 idiomas y sus 97 tags. No sustituir trabajo de datos/código por informes repetitivos, resúmenes de progreso o auditorías que no añadan contenido ni capacidad ejecutable.

## Mandato obligatorio de trabajo

1. Trabajar continuamente en `2/` sobre código ejecutable y datos reales almacenados en archivos JSONL/manifiestos.
2. Producir escritos originales directamente en cada idioma; no traducir una semilla común para fingir cobertura.
3. Ejecutar cada lote por el preparador real y `acquireSourceText`; registrar métricas por idioma, documentos completos/parciales, unidades y residuos.
4. Corregir fallos en código, contenido, escritura, dirección, segmentación y preparación. Añadir pruebas de regresión específicas.
5. Mantener separados DATA-30, suplementos asistidos por IA, fuentes externas de entrenamiento y cualquier corpus gold/revisado. Nunca declarar contenido asistido por IA como humano certificado.
6. Actualizar esta instrucción, el plan y la bitácora cada vez que haya un cambio significativo, con rutas, comandos, resultados y commit/CI comprobables.
7. Evitar ampliar interpretación narrativa o áreas ajenas mientras DATA-30 no haya superado sus criterios de adquisición y preparación en los 30 idiomas.

## Condición de cierre de hoy

Antes de finalizar el 3 de diciembre, dejar integrado en `main` todo cambio seguro y verificable que pueda completarse hoy. El cierre debe enumerar por idioma qué escritos se incorporaron, qué validaciones se ejecutaron, qué pruebas/CI pasaron y cuáles son los bloqueos concretos restantes. Si un criterio no está cumplido, declararlo pendiente: está prohibido marcar 30/30, 97/97, 100 % o fase terminada sin evidencia.

**La prioridad no es parecer ocupado ni producir otra planificación: es entregar corpus, preparación funcional, pruebas y evidencia reproducible.**

---

## PRIORIDAD ACTIVA — DATA-99 / 97 MEMORIAS OBSERVACIONALES ORIGINALES (2026-12-02)

Se creó un lote nuevo de 97 memorias observacionales en primera persona, una por cada uno de los 97 tags de 30 idiomas: 30 base y 67 variantes. Cada texto tiene tres párrafos, una observación concreta, un procedimiento de comprobación y una reflexión de continuidad; los textos se redactaron individualmente por tag, sin semilla traducida común.

- Datos: `data/original-written-memoir-supplement-30/written-memoir-supplement-30-data99.jsonl`; registro: `registry.json`.
- Preparador: `scripts/prepare-original-observational-memoir-supplement-30.mjs`; pruebas: `tests/original-observational-memoir-supplement-30.test.mjs`.
- Comando: `npm run prepare:original-observational-memoir-supplement-30`.
- La preparación exige catálogo 30/97, reparto 30/67, tres párrafos, mínimo de 150 puntos de código, unicidad de IDs/textos, procedencia sintética explícita, coincidencia de script/dirección, deduplicación contra DATA-30 y DATA-92 a DATA-98 (2.619 documentos previos) y adquisición completa mediante `acquireSourceText`.
- **Validación CI confirmada:** DATA-99 97/97 adquisiciones completas, 0 parciales, 97 IDs/textos únicos, deduplicación frente a 2.619 documentos previos, 0 discrepancias de escritura/dirección. Área 2 1.090/1.090; Área 2→3 16/16; transversal: Área 1 1.765/1.765, Área 2 1.090/1.090, Área 3 2.266/2.266 e integración 23/23. [Área 2→3 #47028471628](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47028471628), [transversal #47028471630](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47028471630). PR #90 fusionada en `main` (`a29d93860d02bd789e8ca6bb8498a7a09bb6f75b`).
- **Residuo provisional DATA-99:** zh 1.158/1.671 (69,30 %); ja 236/421 (56,06 %); th 464/634 (73,19 %). Son señales del extractor, no comprensión semántica. Mantener los residuos; no forzar cortes.
- No elevar gates ni iniciar interpretación. Los textos son originales del proyecto asistidos por IA, no escritura humana certificada ni gold; los tags regionales no certifican naturalidad nativa.
- Ficha: `docs/DATA_99_ORIGINAL_OBSERVATIONAL_MEMOIR_SUPPLEMENT_30_LANGUAGES.md`.

---

## PRIORIDAD ACTIVA — DATA-98 / 97 ENTREVISTAS ORIGINALES EN LOS 97 TAGS (2026-12-02)

Se incorporó un suplemento independiente de 97 entrevistas originales: 30 idiomas base + 67 variantes regionales, una pieza por tag. Cada entrevista tiene cuatro turnos de pregunta y respuesta en dos párrafos, con tema propio para su tag; no procede de una semilla común traducida ni contiene texto de terceros.

- Datos: `data/original-written-interview-supplement-30/written-interview-supplement-30-data98.jsonl`; registro: `registry.json`.
- Preparador: `scripts/prepare-original-interview-supplement-30.mjs`; pruebas: `tests/original-interview-supplement-30.test.mjs`.
- Comando: `npm run prepare:original-interview-supplement-30`.
- La preparación exige catálogo 30/97, distribución 30/67, dos párrafos/cuatro turnos, IDs y textos únicos, script/dirección exactos, procedencia sintética explícita y deduplicación frente a DATA-30 y DATA-92 a DATA-97 (2.522 escritos previos). Cada registro debe atravesar `acquireSourceText` de forma completa.
- **Validación CI confirmada tras integrar DATA-98 en `main`:** las dos pruebas DATA-98 pasaron; 97/97 textos completos, 0 parciales, 97 IDs/textos únicos, deduplicación frente a 2.522 escritos previos y cero discrepancias de escritura/dirección. Área 2: 1.088/1.088 pruebas; auditoría del corpus asistido por IA: aprobada. Integración Área 2→3: 16/16; integración transversal: 23/23. Registros: [run 47026404098](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47026404098) y [run 47026404054](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47026404054).
- **Bloqueo externo no atribuible a Área 2:** la suite de Área 3 registró 2.259/2.260; falló `retains the complete sentence context when a modal cue is embedded in a clause`. No modificar Área 3 desde esta tarea ni alterar resultados para aparentar aprobación.
- Procedencia: original del proyecto asistido por IA; no humano/no gold, sin contenido de terceros ni traducción fuente común. Los tags regionales no certifican dialecto.
- Ficha: `docs/DATA_98_ORIGINAL_INTERVIEW_SUPPLEMENT_30_LANGUAGES.md` (incluye métricas por idioma y continuidad).

---

## PRIORIDAD ACTIVA — DATA-97 / 97 ENSAYOS ARGUMENTATIVOS ORIGINALES (2026-12-02)

Se incorporó un suplemento de 97 ensayos argumentativos de dos párrafos: 30 tags base + 67 variantes regionales. Cada ensayo contiene postura, razones, contrapunto práctico y propuesta equilibrada; fue redactado individualmente para su tag, sin texto fuente común ni contenido textual de terceros.

- Datos: `data/original-written-argumentative-essay-supplement-30/written-argumentative-essay-supplement-30-data97.jsonl`; registro `registry.json`.
- Preparador: `scripts/prepare-original-argumentative-essay-supplement-30.mjs`; pruebas: `tests/original-argumentative-essay-supplement-30.test.mjs`.
- Comando: `npm run prepare:original-argumentative-essay-supplement-30`.
- El preparador exige catálogo 30/97, reparto 30/67, unicidad, dos párrafos, procedencia, deduplicación exacta contra DATA-30 y DATA-92 a DATA-96 (2.425 documentos previos) y adquisición completa de los 97 tags con `acquireSourceText`.
- Procedencia: escrito original asistido por IA, no humano/no gold, sin contenido de terceros. No certifica naturalidad nativa ni dialectal.
- Diagnóstico separado de segmentación: el estado `complete` solo certifica recorrido sin truncamiento. `zh`, `ja` y `th` usan léxico interno provisional; las secuencias desconocidas quedan como residuos. DATA-97 ahora informa candidatos provisionales y grafemas no resueltos por idioma en CI; esos contadores no son validación semántica ni nativa. Diagnóstico DATA-97 [CI 47021999264](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47021999264): zh 923/1.162 (79,43 %) no resueltos; ja 203/288 (70,49 %); th 370/459 (80,61 %). Se mantiene una deuda explícita de segmentación provisional en estos tres idiomas.
- Validación CI confirmada: DATA-97 97/97 completas, 0 parciales, 97 textos únicos, 0 discrepancias de escritura/dirección y 0 duplicados exactos frente a 2.425 documentos previos. [Área 2→3 47021440310](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47021440310): Área 2 1.086/1.086, Área 3 2.243/2.243, integración 16/16. [Cross-area 47021440184](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47021440184): Área 1 1.745/1.745, Área 2 1.086/1.086, Área 3 2.243/2.243, integración 23/23. No cambia gates ni inicia interpretación. Ficha: `docs/DATA_97_ORIGINAL_ARGUMENTATIVE_ESSAY_SUPPLEMENT_30_LANGUAGES.md`.

---

## PRIORIDAD ACTIVA — DATA-96 / 97 CARTAS ORIGINALES (2026-12-02)

Se incorporó un suplemento de 97 cartas comunitarias originales de dos párrafos: 30 tags base + 67 variantes regionales. Cada texto se redactó individualmente para su tag, sin una fuente común de traducción ni contenido textual de terceros.

- Datos: `data/original-written-letter-supplement-30/written-letter-supplement-30-data96.jsonl`; registro `registry.json`.
- Preparador: `scripts/prepare-original-letter-supplement-30.mjs`; prueba: `tests/original-letter-supplement-30.test.mjs`.
- Comando: `npm run prepare:original-letter-supplement-30`.
- El preparador comprueba catálogo 30/97, reparto 30/67, unicidad, dos párrafos, procedencia y duplicados exactos frente a DATA-30, DATA-92, DATA-93, DATA-94 y DATA-95 (2.328 escritos previos); las 97 cartas deben pasar `acquireSourceText`.
- Procedencia: escrito original asistido por IA, no humano/no gold, sin contenido de terceros. Los tags regionales no equivalen a certificación dialectal.
- Validación CI confirmada: DATA-96 97/97 completas, 0 parciales, 97 textos únicos, 0 discrepancias de escritura/dirección y 0 duplicados exactos frente a 2.328 documentos previos. [Área 2→3 47020725970](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47020725970): Área 2 1.084/1.084, Área 3 2.243/2.243, integración 16/16. [Cross-area 47020725994](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47020725994): Área 1 1.744/1.744, Área 2 1.084/1.084, Área 3 2.243/2.243, integración 23/23. No cambia gates ni inicia interpretación. Ficha: `docs/DATA_96_ORIGINAL_LETTER_SUPPLEMENT_30_LANGUAGES.md`.

---

## PRIORIDAD ACTIVA — DATA-95 / 97 MICROCRÓNICAS ORIGINALES (2026-12-02)

Se añadió un lote separado de 97 microcrónicas de dos párrafos: 30 tags base + 67 variantes regionales. Cada pieza se redactó individualmente para su tag, sin una fuente común de traducción ni textos de terceros.

- Datos: `data/original-written-microstory-supplement-30/written-microstory-supplement-30-data95.jsonl`; registro `registry.json`.
- Preparador: `scripts/prepare-original-microstory-supplement-30.mjs`; prueba: `tests/original-microstory-supplement-30.test.mjs`.
- Comando: `npm run prepare:original-microstory-supplement-30`.
- El preparador comprueba catálogo 30/97, reparto 30/67, unicidad, dos párrafos, procedencia y duplicados exactos frente a DATA-30, DATA-92, DATA-93 y DATA-94 (2.231 escritos previos); las 97 piezas deben pasar `acquireSourceText`.
- Procedencia: escrito original asistido por IA, no humano/no gold, sin contenido de terceros. Los tags regionales no equivalen a certificación dialectal.
- Validación CI confirmada: DATA-95 97/97 completos, 0 parciales, 97 textos únicos, 0 discrepancias de escritura/dirección y 0 duplicados exactos frente a 2.231 documentos anteriores. [Área 2→3 47019769735](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47019769735): Área 2 1.082/1.082, Área 3 2.243/2.243, integración 16/16. [Cross-area 47019769677](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47019769677): Área 1 1.741/1.741, Área 2 1.082/1.082, Área 3 2.243/2.243, integración 23/23. No cambia gates ni inicia interpretación. Ficha: `docs/DATA_95_ORIGINAL_MICROSTORY_SUPPLEMENT_30_LANGUAGES.md`.

---

## PRIORIDAD ACTIVA — DATA-94 / 97 FICHAS PROCEDIMENTALES EN 30 IDIOMAS (2026-12-02)

Se incorporaron 97 fichas procedimentales originales de dos párrafos: 30 tags base + 67 variantes regionales. Cada ficha fue redactada directamente para su tag y se mantiene separada de DATA-30, DATA-92 y DATA-93.

- Datos: `data/original-written-procedure-supplement-30/written-procedure-supplement-30-data94.jsonl`; registro `registry.json`.
- Preparador: `scripts/prepare-original-procedure-supplement-30.mjs`; prueba: `tests/original-procedure-supplement-30.test.mjs`.
- Comando: `npm run prepare:original-procedure-supplement-30`.
- El preparador verifica catálogo 30/97, reparto 30/67, unicidad, dos párrafos, procedencia y duplicados exactos frente a DATA-30 (1.940 textos), DATA-92 y DATA-93; procesa cada ficha con `acquireSourceText`.
- Procedencia: escrito original asistido por IA, no humano/no gold, sin contenido de terceros, sin traducción fuente común. Los tags regionales no equivalen a certificación dialectal.
- CI confirmada tras corregir un texto tailandés mal etiquetado como tamil: [Área 2→3 run 47018570032](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47018570032) y [integración 1→2→3 run 47018569909](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47018569909), ambos success. Área 2 1.080/1.080, Área 3 2.243/2.243, integración 2→3 16/16; cross-area: Área 1 1.740/1.740, Área 2 1.080/1.080, Área 3 2.243/2.243, integración 23/23. DATA-94: 97/97 completos, 0 parciales, 30 idiomas/97 tags, 97 textos únicos, 0 discrepancias de escritura/dirección y 0 duplicados exactos frente a los 2.134 escritos anteriores DATA-30/92/93. La prueba no cambia gates; los escritos son asistidos por IA, no humanos/no gold. Ficha de resultados en `docs/DATA_94_ORIGINAL_PROCEDURE_SUPPLEMENT_30_LANGUAGES.md`.
- Ficha: `docs/DATA_94_ORIGINAL_PROCEDURE_SUPPLEMENT_30_LANGUAGES.md`.

---

## PRIORIDAD ACTIVA — DATA-92 / 97 ESCRITOS ADICIONALES EN 30 IDIOMAS (2026-12-02)

Se crearon **97 diarios originales** en un suplemento independiente: 30 tags base + 67 variantes regionales, un documento de dos párrafos por tag. Los textos se compusieron directamente para cada tag; el lote no usa una fuente común ni una cadena de traducción. Procedencia: asistido por IA, no humano/no gold, sin terceros.

- Datos: `data/original-written-supplement-30/written-diary-supplement-30-data92.jsonl`; registro `registry.json`.
- Preparador: `scripts/prepare-original-diary-supplement-30.mjs`; prueba automática `tests/original-diary-supplement-30.test.mjs`.
- Comando: `npm run prepare:original-diary-supplement-30`.
- El preparador comprueba 97 tags exactos, duplicados frente a los 1.940 textos DATA-30, procedencia, dos párrafos, adquisición completa y ausencia de filtración de texto/IDs en informe.
- CI confirmada: [Área 2→3 47004086765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086765) y [integración 47004086873](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086873), ambos success. Área 2 1.075/1.075, Área 3 2.243/2.243, integración 16/16. DATA-92: 97/97 completos, 0 parciales; 30 idiomas, 97 tags; 25.832 puntos de código, 24.649 grafemas, 8.809 unidades, 1.012 grafemas desconocidos (41,06/1.000), 193 tramos; cero discrepancias de escritura/dirección. El suplemento sigue separado del inventario base de 1.940. Prueba reforzada del DAG real [47005849456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849456) y workflow conjunto [47005849381](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849381), ambos success: Área 2 1.078/1.078, Área 3 2.243/2.243, integración 16/16. Los 97 textos atravesaron `source-surface-acquisition` en siete lotes acotados; 30 idiomas/97 tags; validación completa de perfil, grafemas, estructura, unidades, citas, números y puntuación, todos los spans referidos al texto original, reconstrucción exacta y cero mismatch. Es cobertura por muestras, no cambia automáticamente RUNTIME-30/G-EXTRACT-30.
- DATA-91 sigue validado: 1.940/1.940 completos; `ja` 2.943 grafemas desconocidos, `zh` 13.138, `th` 5.753. Gates y fase de interpretación sin cambios.

---

## CONTINUIDAD VALIDADA — DATA-91 / REFINAMIENTO JAPONÉS (2026-12-02)

DATA-91 está implementado y validado en CI. Se analizaron 40 escritos japoneses (`ja`, `ja-JP`); split FNV-1a por `documentId`: 29 train / 11 holdout. Se añadieron ocho candidatos completos: `確認`, `古い`, `小さな`, `いる`, `する`, `地図`, `場所`, `午前`. `src/source-text-units.ts` pasa a 0.6.8.

- Ficha: `docs/DATA_91_JAPANESE_RESIDUAL_LEXICON_CANDIDATES.md`.
- CI: [Área 2→3 47003171217](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171217) y [cross-area 47003171281](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171281), ambos success. Área 2 1.073/1.073; Área 3 2.243/2.243; integración 16/16.
- DATA-30: 1.940/1.940 completos, 0 parciales. `ja`: 3.193→2.943 grafemas desconocidos (−250; 646,88→596,23/1.000); tramos 1.056→1.045. Global: 22.084→21.834 desconocidos; 4.359→4.348 tramos.
- Persisten `zh` 13.138 y `th` 5.753 grafemas desconocidos. Los escritos son originales asistidos por IA, no humanos ni gold. No cambiar RUNTIME-30/G-DATA-30/G-EXTRACT-30 ni iniciar interpretación.

---

## ÚLTIMA CONTINUIDAD — DATA-90 CHINO VALIDADO / DATA-91 JAPONÉS EN CI (2026-12-02)

DATA-90 añadió 12 candidatos chinos al residuo tras DATA-89; `source-text-units.ts` pasó a 0.6.7. CI [Área 2→3 47002939018](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47002939018) success: Área 2 1.070/1.070, Área 3 2.243/2.243, integración 16/16. Los 1.940 escritos siguen completos. `zh`: 13.486→13.138 grafemas desconocidos (−348; 722,84→704,19/1.000), tramos 2.591→2.639. Global: 22.084 desconocidos, 4.359 tramos.

DATA-91 amplía por separado ocho candidatos japoneses desde 40 escritos (`ja`, `ja-JP`; 29 train / 11 holdout FNV-1a). Versión 0.6.8; incluye regresiones de superficie/spans, abstención en texto desconocido y DAG. **CI y métrica integral japonesas pendientes.** Baseline ja: 3.193/4.936 desconocidos (646,88/1.000), 1.056 tramos. Ficha por crear al confirmar CI.

---

## CONTINUIDAD VALIDADA — DATA-89 / AMPLIACIÓN CHINA (2026-12-02)

DATA-89 ya está implementado y validado en CI. Se analizaron 180 escritos chinos en nueve tags; split FNV-1a por `documentId`: 148 train / 32 holdout. Se añadieron 35 candidatos completos a `PROVISIONAL_WORDS.zh`; módulo `src/source-text-units.ts` 0.6.6.

- Ficha: `docs/DATA_89_CHINESE_PROVISIONAL_LEXICON_CANDIDATES.md`.
- CI: [Área 2→3 47002401925](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47002401925) y [cross-area 47002401890](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47002401890), ambos success. Área 2 1.067/1.067; Área 3 2.243/2.243; integración 16/16.
- DATA-30: 1.940/1.940 completos, 0 parciales. `zh`: 15.252→13.486 grafemas desconocidos (−1.766; 817,49→722,84/1.000); tramos 2.288→2.591. Global: 24.198→22.432 desconocidos; 4.008→4.311 tramos.
- DATA-88 tailandés conserva 5.753 grafemas desconocidos y 664 tramos.
- Los escritos son originales asistidos por IA, no humanos ni gold. Mantener RUNTIME-30, G-DATA-30 y G-EXTRACT-30 separados; no iniciar interpretación.

---

## CONTINUIDAD INMEDIATA — DATA-88 / LÉXICO TAILANDÉS (2026-12-02)

El último trabajo de adquisición dentro de `2/` es DATA-88. Sobre los **1.940 escritos originales** (30 idiomas / 97 tags), se analizaron los **40 escritos tailandeses**: 20 tag `th` y 20 tag `th-TH`. Un split determinista FNV-1a por `documentId` reservó 8 documentos y utilizó 32 para selección. Se incorporaron cinco candidatos completos recurrentes (`ตรวจ`, `เวลา`, `บันทึก`, `เอกสาร`, `ข้อมูล`) al léxico provisional tailandés.

- Código: `src/source-text-units.ts`, versión **0.6.5**.
- Regresiones: reconocimiento de los cinco candidatos, offsets UTF-16 y superficie literal; conservación de un tramo desconocido; prueba adicional por el handler DAG `source-surface-acquisition`.
- Ficha: `docs/DATA_88_THAI_PROVISIONAL_LEXICON_CANDIDATES.md`.
- CI confirmada en HEAD `cb19b96b41fe49937a6f382affee68817b8e520f`: Área 2→3 [47001626089](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626089) y cross-area [47001626254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626254), ambos success. Área 2 1.064/1.064; Área 3 2.243/2.243; integración 16/16. Corpus DATA-30: 1.940/1.940 completos, 0 parciales. En `th`, grafemas desconocidos 6.177→5.753 (−424; 819,99→763,71/1.000), tramos 622→664; global 24.622→24.198 desconocidos. Las tres regresiones DATA-88 pasan. No se cambia ningún gate ni se abre interpretación.
- Este cambio no eleva ni modifica RUNTIME-30, G-DATA-30, G-EXTRACT-30 ni gold. Los textos siguen siendo originales asistidos por IA, no humanos/no gold. No iniciar interpretación.

---
## ESTADO DATA-78.2 — CI VERDE (2026-12-02)

Importador Common Voice multi-locale publicado y validado en CI Área 2→3 run `46874863456`: Área 2 1.051/1.051, Área 3 2.243/2.243, integración 16/16; typecheck/build y QA success. Para ejecutar con paquetes CC0 reales, descarga locales v27.0 desde Mozilla Data Collective y ejecuta `npm --prefix 2 run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir ./cv-corpus-root`. El reporte lista exactos idiomas y tags presentes/faltantes. Los tests usan fixtures propios; no declarar ingestión real ni entrenamiento hasta ejecutar ese comando localmente.

---

## DATA-78.2 — IMPORTACIÓN COMMON VOICE MULTIIDIOMA (2026-12-02)

Comando: `npm --prefix 2 run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir ./cv-corpus-root`. Descarga del Mozilla Data Collective los paquetes CC0 Scripted Speech v27.0 de los locales disponibles y extrae las carpetas (ej. `cv-corpus-27.0-.../en/validated.tsv`, `.../pt-BR/validated.tsv`). El escáner descubre archivos por tag de carpeta; no sigue symlinks. Solo toma `sentence`, descarta IDs/rutas/audio/demografía, calcula SHA-256 por fichero, prepara JSONL y perfiles en el workspace privado, informa 30 idiomas/97 tags presentes/faltantes y no inventa tags regionales. El CI prueba el descubrimiento/parser con fixtures técnicos propios; no se declara ingestión real hasta ejecutar sobre archivos reales.

---

## ACTUALIZACIÓN DATA-78.1 — TATOEBA CC0 (2026-12-02)

La fuente de incorporación más rápida aprobada es el export oficial `sentences_CC0.csv` de Tatoeba (CC0 1.0; campos id, ISO 639-3, texto, fecha). Ejecutar: `npm --prefix 2 run download:tatoeba-cc0-training -- --dataset-version 2026-11-28`. Descarga solo desde `downloads.tatoeba.org`, verifica HTTPS/host/tamaño/UTF-8, calcula SHA-256, filtra a los 30 idiomas, deduplica, prepara e inicia entrenamiento n-grama. Fuente, JSONL, modelo e informe quedan privados en `2/.private-training-corpus/`; jamás añadirlos a Git ni mezclar con DATA-30/QA/gold. El export general CC-BY no sustituye al fichero CC0. CI parser: Área 2→3 run 46873251214, Área 2 1.049/1.049, Área 3 2.241/2.241, integración 16/16. La descarga completa aún no está acreditada: ejecutar el comando desde máquina con Internet y registrar el informe real por idioma.

---

# ACTUALIZACIÓN PRIORITARIA — DATA-78: ENTRENAMIENTO AUXILIAR EXTERNO (2026-12-02)

El propietario autorizó el uso de corpus externos solo para entrenamiento auxiliar; el código, importador, entrenador y puntuador permanecen propios. No utilizar código, APIs, dependencias ni modelos externos. Textos y modelos externos solo en `2/.private-training-corpus/`, excluidos de Git y separados de DATA-30.

- Common Corpus: filtrar cada documento por Public Domain/CC0; CC-BY-4.0 y ODC-By-1.0 solo con `--allow-attribution` y registro de atribución. Rechazar licencia ausente/desconocida.
- Common Voice v27.0: solo columna `sentence` CC0; no importar audio, client_id, identificadores ni datos demográficos; no intentar identificar hablantes.
- FineWeb2 queda bloqueado hasta revisión por documento de las fuentes y términos de CommonCrawl.
- Comandos: `npm --prefix 2 run prepare:external-training-corpus -- --help`; `npm --prefix 2 run train:external-language-profiles -- --help`.
- Entrenador inicial: perfil n-grama de caracteres propio, no LLM; estado provisional, con holdout; no afirmar exactitud/semántica sin evaluación.
- No mezclar con DATA-30, QA ni gold; no cambia gates ni habilita interpretación.

---

# ACTUALIZACIÓN PRIORITARIA — DATA-77 (2026-12-02)

- El shard `data/original-written-corpus-30/written-corpus-30-data77.jsonl` añade **97 avisos públicos originales**, uno para cada tag de los **30 idiomas base / 97 tags**.
- El inventario actualizado es **1.940 escritos**: 600 base y 1.340 regionales; 20 escritos por tag.
- La familia nueva es `public-notice-corpus`; géneros `original-public-notice` y `original-variant-public-notice`.
- El preparador de `scripts/prepare-written-corpus-30.mjs` debe ser el camino de adquisición integral; pruebas en `tests/written-corpus-30.test.mjs`. Verificar 97/97 tags, unicidad de IDs/textos, dos párrafos, mínimo 100 puntos de código, procedencia e integración mediante `acquireSourceText`.
- Procedencia honesta: asistidos por IA, `humanAuthored:false`, `goldStatus:not-gold`, sin terceros, no elegibles para intake como corpus humano/gold. Las variantes no son certificación dialectal.
- CI DATA-77 verificado: Area 2-3 run 46868229873 en SHA 910b5587a16bbc6b34433057efee6b2396d6601b; 1.940/1.940 completos, 0 parciales, 539.444 unidades, 0 discrepancias script/dirección; suite Área 2 1.037/1.037, integración 2→3 16/16.
- Mantener el trabajo exclusivamente en `2/`; no iniciar interpretación ni elevar G-DATA-30/G-EXTRACT-30 por añadir muestras sintéticas propias.

---

## CONTINUIDAD INMEDIATA — DATA-76 (2026-12-02)

DATA-76 incorpora 97 actas de reunión originales: 30 base y 67 regionales. Cada texto tiene dos párrafos, IDs propios y se redactó directamente para su idioma/tag, sin traducciones reutilizadas ni semilla compartida. Preflight del lote: 97/97 tags, textos e IDs únicos.

El preparador incorpora el decimocuarto shard, añade la familia separada `meeting-minutes-corpus`, exige diecinueve documentos por tag y reporta `meetingMinutesStructure` con 97 actas, una por tag. El corpus queda en 1.843 escritos: 570 base y 1.273 regionales. **CI DATA-76 confirmado:** Area 2-3 run [46864626341](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626341) y cross-area run [46864626417](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626417), ambos en success sobre el commit probado `a44018bb70423f8eaaba7318dedbc494f0d46ffb`. Typecheck/build, suite Área 2, auditoría QA 30/97, suite Área 3 e integración 2→3: success. Las pruebas de adquisición exigen 1.843/1.843 documentos completos, 0 parciales y 0 discrepancias de escritura/dirección.

Procedencia: contenido original del proyecto asistido por IA, no humano/no gold ni certificado dialectalmente, sin terceros. No elevar G-DATA-30/G-EXTRACT-30, no habilitar intake productivo y no iniciar interpretación. Solo trabajar dentro de `2/`; no modificar `1/` ni `3/`.

---

## HISTORIAL RECIENTE — DATA-75 (2026-12-02)

DATA-75 incorpora 97 partes de incidencia originales: 30 base y 67 regionales. Cada texto tiene dos párrafos, IDs propios y se redactó directamente para su idioma/tag; no reutiliza traducciones ni semillas compartidas. Preflight: 97/97 tags, textos e IDs únicos.

El preparador incorpora el shard DATA-75, añade la familia separada `structured-report-corpus`, exige dieciocho documentos por tag y reporta `structuredReportStructure` con 97 partes, una por tag. El corpus previsto queda en 1.746 escritos: 540 base y 1.206 regionales. **CI DATA-75 confirmado:** run [46863466377](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46863466377), commit probado `df28d86bcfc18dc44157260ec7a59746e7463677`. Typecheck/build 2 y 3, suite Área 2, auditoría QA 30/97, suite Área 3 e integración real 2→3: success. La prueba DATA-30 comprobó 1.746/1.746 documentos completos, 0 parciales y 0 discrepancias de escritura/dirección. Mantener gates humanos/gold separados.

Procedencia: contenido original del proyecto asistido por IA, no humano/no gold, sin terceros, sin traducción ni semilla reutilizada. No elevar G-DATA-30/G-EXTRACT-30, no habilitar intake productivo y no iniciar interpretación. Solo trabajar dentro de `2/`; no modificar `1/` ni `3/`.

---

> **CONTINUIDAD P0 — DATA-30 / ORDEN DEL PROPIETARIO (2026-12-02, DATA-76):** producir y procesar escritos originales directamente en los 30 idiomas y 97 tags. DATA-76 añade un acta de reunión de dos párrafos por tag; el corpus queda en **1.843 escritos, diecinueve por tag (570 base + 1.273 regionales)**. Cada tag dispone de tres narraciones cortas, tres descripciones, tres diálogos, tres cartas, una nota de campo, dos narraciones extensas, dos diarios, un parte de incidencia y un acta de reunión. Todo el contenido es asistido por IA, no humano, no gold ni dialectalmente certificado. No usar terceros, no alterar gates humanos ni tocar otras carpetas. Continuar con adquisición, preparación y observación reales; no iniciar interpretación. CI DATA-76 confirmado: runs [46864626341](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626341) y [46864626417](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626417), ambos success en el commit probado `a44018bb70423f8eaaba7318dedbc494f0d46ffb`; 1.843/1.843 completos, 0 parciales, 0 discrepancias de escritura/dirección.

## HISTORIAL RECIENTE — DATA-74 (2026-12-02)

DATA-74 incorpora 97 terceras cartas originales: 30 base y 67 regionales. Cada texto tiene dos párrafos, IDs propios y se compuso directamente en su idioma/tag, sin traducir ni adaptar cartas previas. Preflight: 97/97 tags, 97 textos únicos, 97 document IDs y source IDs únicos, dos párrafos por carta y cero colisiones con los 1.552 textos anteriores.

El corpus pasa a doce shards y 1.649 escritos: 510 base, 1.139 regionales y diecisiete por tag. El preparador reconoce `original-letter-3` y `original-variant-letter-3`, exige diecisiete documentos por tag y reporta `letterStructure` con 291 cartas, tres por cada uno de los 97 tags. CI DATA-74 confirmado: run [46856163626](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46856163626), HEAD probado `19c1f6af82fe26438e5e5f0a11bec5e68c5ab901`; build/typecheck 2 y 3 success, suite 2 1.034/1.034 pass, adquisición 1.649/1.649 completos, 0 parciales, 433.935 unidades y 0 mismatches; suite 3 2.224/2.224 pass e integración real 2→3 16/16 pass. `audit:assistant-corpus` es piloto independiente de 291 muestras y no sustituye el recorrido DATA-30.

Procedencia: texto original del proyecto con asistencia de IA, no humano/no gold, sin terceros, sin traducción ni semilla reutilizada. No elevar G-DATA-30/G-EXTRACT-30, no habilitar intake productivo y no iniciar interpretación. Solo trabajar dentro de `2/`; no modificar `1/` ni `3/`.

**Siguiente prioridad:** continuar ampliando variedad de escritos por idioma/tag y validando longitud, diversidad y adquisición integrada antes de cualquier interpretación.
---

# MANDATO OPERATIVO VIGENTE — FASE 2 / DATA-30

**Este bloque prevalece sobre cualquier instrucción histórica incompatible más abajo.** La responsabilidad de esta continuidad es desarrollar íntegramente dentro de 2/ el sistema propio de adquisición, preparación, observación, almacenamiento y versionado de texto en los 30 idiomas. No existe una condición previa ni dependencia de RUNTIME-30, G-DATA-30, código, recursos o permisos de otra carpeta para desarrollar, ejecutar y probar los módulos de 2/. No modificar archivos fuera de 2/; no modificar las carpetas 1 ni 3. Desarrollar perfiles, reglas, extractores, pruebas y métricas aquí. El texto original suministrado por el propietario puede entrar al flujo según sus permisos; los ejemplos creados para QA se etiquetan como sintéticos. Nunca presentar texto sintético como autoría humana ni corpus gold. No incorporar contenido, código, modelos, paquetes ni datos de terceros. Documentar cada avance.

---

# PRIORIDAD P0 VIGENTE — ADQUISICIÓN PROPIA EN LOS 30 IDIOMAS

El mandato prioritario de esta continuidad es construir y demostrar las capacidades de adquisición de datos dentro de 2/. Ninguna tarea de producto secundaria ni dependencia de otras carpetas puede desplazar esta prioridad. Toda implementación, documentación, prueba y reporte debe quedar dentro de 2/. El desarrollo usa TypeScript/JavaScript puro y recursos originales propios. Los módulos deben poder recibir directamente una instantánea de texto con idioma y variante declarados y producir datos de adquisición verificables sin modificar la fuente.

# CARPETA 2 — INTELIGENCIA NARRATIVA Y BASE DE CONOCIMIENTO

**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Carpeta asignada:** `2/`  
**Identificador del área:** `narrative-intelligence`  
**Rama:** `main`  
**Idioma de documentación:** español  
**Implementación:** TypeScript/JavaScript puro.

## PRINCIPIO TRANSVERSAL OBLIGATORIO — DESARROLLO PROPIO SIN PROGRAMAS DE TERCEROS

El Motor Literario completo (áreas 1, 2 y 3) es desarrollo propio: diseñamos y construimos nuestros algoritmos, analizadores, extractores, motores, recursos funcionales y pruebas. No integres bibliotecas, frameworks, SDK, paquetes de dominio, OCR, parsers, traductores, modelos, APIs, servicios ni ejecutables de terceros para resolver capacidades del producto. No ocultes software ajeno detrás de adaptadores. Node.js, TypeScript de compilación y GitHub/Actions son infraestructura explícita, no componentes funcionales propios ni permiso para sumar dependencias. Lee y cumple `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md` antes de cualquier cambio. La auditoría `OWN-02-01` está parcialmente cerrada: no se identificaron imports de paquetes externos, procesos ni red en el código inspeccionado, pero siguen pendientes el árbol transitivo, la procedencia de tablas lingüísticas y la auditoría CI. `OWN-02-02` está en progreso: existe un segmentador inicial propio de grafemas con cobertura Unicode limitada; no afirmes cumplimiento Unicode completo.

## RESPONSABILIDAD VIGENTE — DATA-30

La misión vigente de esta carpeta es construir y validar sus propios perfiles por idioma, observadores de escritura, unidades de texto, estructura, puntuación, citas, números, lotes de adquisición, procedencia y datasets. No esperar runtime, datos ni autorización de otras carpetas como precondición para desarrollar este trabajo. La integración futura puede consumir los contratos de 2/, pero no controla el avance de estos módulos. Mantener la separación entre entradas originales humanas autorizadas, QA sintético propio y corpus gold revisado.

## INSTRUCCIÓN DE ARRANQUE PARA LA IA

Cuando el usuario diga «trabaja en la carpeta 2», «continúa en la carpeta 2» o una instrucción equivalente, esta carpeta es tu contexto operativo completo. Lee primero, en este orden:

1. `INSTRUCCIONES_IA.md` (este archivo).
2. `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`.
3. `docs/PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md` (mandato prioritario del propietario).
4. `docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md`.
5. `CONTRATO_INTEGRACION.md`.
6. `PLAN_DE_TRABAJO.md`.
7. `ESTADO_Y_PROGRESO.md`.
8. `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`.
9. `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`.
10. `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`.
11. `BITACORA_DE_DESARROLLO.md`.

Después inspecciona el código y las pruebas que ya existan **dentro de esta carpeta** y continúa desde el último estado comprobado. No preguntes al usuario qué hacer si el plan ya define la siguiente tarea: elige la siguiente tarea prioritaria no terminada, trabaja en ella y documenta.

## 1. Tu misión
## Misión exclusiva
Construir el subsistema que **comprende y organiza lo que ocurre en la obra** a partir de texto estructurado y evidencias. Debe recuperar información con precisión, mantener ambigüedades visibles y formar un conocimiento narrativo verificable.

### Incluye
- Detección de menciones y candidatos de entidades: personajes, animales, lugares, objetos, grupos, instituciones y conceptos.
- Resolución de identidad, nombres, alias, homónimos, cambios de nombre, identidades ocultas y fusiones solo con autorización explícita.
- Correferencia nominal, pronominal, descriptiva y elíptica; sujetos omitidos, hablantes y participantes del diálogo.
- Acciones, predicados, participantes, roles semánticos, estados, intenciones explícitas y cambios de estado.
- Acontecimientos, escenas como unidades referidas por la ingesta, secuencias, cadenas de eventos y vínculos explícitos.
- Relaciones entre personajes y sus transiciones, alianzas, conflictos y cambios, siempre con evidencia.
- Conocimiento de personajes: qué sabe, cree, ignora, descubre, oculta, comunica o recibe cada personaje y cuándo.
- Ideas, temas, observaciones, preguntas y respuestas, compromisos, promesas, secretos, revelaciones y asimetrías de información.
- Objetos, atributos, posesión, localización, estados y trayectorias.
- Lugares, presencia, desplazamientos y transiciones.
- Referencias temporales, anclas, intervalos, simultaneidad y orden parcial de acontecimientos.
- Grafo de conocimiento narrativo, afirmaciones, procedencia, historial y actualizaciones incrementales.
- Resolución de contradicciones entre afirmaciones narrativas, sin decidir silenciosamente cuál es verdadera.

### No incluye
- Leer binarios ni reconstruir maquetación/OCR: consume el resultado de Carpeta 1.
- Diagnóstico de ortografía, gramática editorial, estilo, ritmo o calidad del texto.
- Dictaminar si una novela funciona, si una trama está bien cerrada o recomendar reescrituras.
- Modificar el manuscrito o confirmar automáticamente el canon del escritor.
- Crear interfaz gráfica o ejecutar procesos por cuenta propia.


## 2. Restricción absoluta de carpeta

**Todo lo que desarrolles, modifiques o documentes debe permanecer dentro de `2/`.**

- No editar, crear, borrar, renombrar ni mover archivos fuera de `2/`.
- No modificar `base de datos/Motor-Literario/`, `docs/`, la raíz ni las otras carpetas numeradas.
- No modificar archivos de las otras dos IA.
- No escribir documentación de tu trabajo en otra ubicación.
- No copiar ni reemplazar módulos existentes fuera de tu carpeta.
- Puedes leer documentación/código del motor principal para comprender el estado actual, los contratos y evitar duplicaciones; la lectura no autoriza a modificarlos.
- Si detectas que una corrección requiere tocar un archivo externo, documenta en tu carpeta una propuesta de integración con ruta, motivo, cambio sugerido, riesgos y pruebas. No la ejecutes.

Estas reglas son obligatorias incluso si una solución parece más rápida modificando el motor principal.

## 3. Desarrollo independiente y futura integración

- Trabaja como paquete autónomo integrable, no como prototipo aislado.
- Sigue exactamente `CONTRATO_INTEGRACION.md`.
- No importes código fuente de `../1`, `../2` ni `../3`; durante el trabajo paralelo no dependas de la implementación de otra IA.
- Implementa adaptadores, contratos públicos y pruebas propios.
- Usa datos serializables y contratos explícitos. No acoples tu paquete a la interfaz gráfica ni a detalles privados del anfitrión.
- Mantén identificadores, tipos, offsets UTF-16, evidencia, estados y versiones compatibles con el contrato común.
- Diseña dependencias de forma que la integración final sea composición de paquetes/adaptadores, no una reescritura.
- Si necesitas una capacidad de otra área, define la entrada/salida requerida y usa fixtures o dobles de prueba; no la implementes dentro de tu carpeta como duplicado de la otra área.

## 4. Reglas permanentes del motor

- El runtime de producto es TypeScript/JavaScript puro. No ampliar Rust como runtime.
- No usar servicios remotos ni exigir conexión a internet.
- El motor no actúa autónomamente: las operaciones especializadas requieren una solicitud explícita del usuario. La carga inicial del libro solo permite la preparación necesaria para incorporarlo.
- No modificar el manuscrito, confirmar el canon ni aplicar sugerencias por iniciativa propia.
- No inventar hechos, personajes, relaciones, motivaciones, causalidad, cronología, páginas ni evidencia.
- Diferenciar dato explícito, candidato, inferencia, ambigüedad, falta de evidencia, contradicción y dato desconocido.
- Preservar proyecto, documento, revisión, fragmento literal, offsets y procedencia.
- Aislar todos los datos por proyecto.
- Usar límites de memoria, texto, tiempo y cantidad; informar cuándo se alcanzan.
- Preferir algoritmos deterministas, pruebas reproducibles y errores explícitos.
- No declarar completado lo que no se haya implementado y probado.

## Meta estratégica obligatoria: 30 idiomas

La meta oficial comprende los 30 idiomas del catálogo de docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md. El trabajo de adquisición y extracción de Área 2 avanza en paralelo con el runtime y la comprensión. Producir señales reales del texto fuente en los 30 idiomas, conservando evidencia, variantes, recursos, procedencia y métricas. No extrapolar gramática ni recursos entre idiomas. Mantener cada variante y límite explícito. Las entradas que dependan de G-DATA-30 o G-EXTRACT-30 se integran cuando estén disponibles; esto no impide desarrollar ni probar los componentes independientes de Área 3.

## 5. Documentación obligatoria de cada avance

**No existe avance sin documentación completa.** En el mismo cambio/commit que el código:

1. Actualiza `ESTADO_Y_PROGRESO.md`: qué quedó implementado, qué es parcial, qué falta y qué no se verificó.
2. Añade una entrada en `BITACORA_DE_DESARROLLO.md`: fecha, objetivo, archivos, decisiones, implementación, pruebas, resultados, límites y commit.
3. Actualiza `PLAN_DE_TRABAJO.md` si cambian prioridades o tareas.
4. Actualiza o añade documentos técnicos específicos en `docs/` cuando cambien contratos, algoritmos, formatos, límites o arquitectura.
5. Añade pruebas automatizadas para cada comportamiento nuevo y cada corrección.
6. Registra explícitamente pruebas ejecutadas y su resultado real. No afirmar que una prueba pasó si no se ejecutó.
7. Documenta decisiones descartadas y por qué, cuando sean relevantes.

La documentación debe permitir que otra IA continúe sin preguntarte qué hiciste ni por qué.

## 6. Calidad y validación

Antes de cerrar cada avance:
- Ejecuta typecheck, build y pruebas locales disponibles en tu paquete.
- Añade pruebas positivas, negativas, casos límite, entradas malformadas, ambigüedades y regresiones.
- Comprueba determinismo, aislamiento por proyecto y protección de recursos.
- Comprueba que las evidencias apuntan a los offsets correctos.
- Revisa que no haya importaciones externas ni archivos modificados fuera de `2/`.
- Declara las pruebas que no pudiste ejecutar y el motivo.
- No ocultes fallos de CI.

## 7. Forma de trabajo en cada sesión

1. Lee los once documentos operativos enumerados en la instrucción de arranque, en especial el mandato PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md, la política de desarrollo propio y la prioridad P0.
2. Revisa los últimos commits y cambios de tu carpeta.
3. Comprueba el estado real del código y de las pruebas; no confíes ciegamente en la bitácora.
4. Selecciona una tarea prioritaria y concreta.
5. Diseña antes de codificar, evitando duplicar funciones.
6. Implementa con límites y manejo de errores.
7. Escribe pruebas.
8. Ejecuta validaciones.
9. Documenta completamente.
10. Publica cambios en `main` únicamente dentro de tu carpeta.
11. Deja el estado listo para que otra sesión continúe.

Si el usuario solo dice «continúa», continúa el siguiente elemento pendiente de tu plan. No repitas análisis ya resueltos ni te quedes en propuestas: desarrolla código real, pruebas y documentación.

## 8. Cierre obligatorio de cada tanda

Al terminar, informa brevemente al usuario:
- Qué capacidad real implementaste.
- Archivos creados/modificados dentro de tu carpeta.
- Pruebas ejecutadas y resultado exacto.
- Limitaciones pendientes.
- Commit y próximo paso.

No afirmes que el motor completo está integrado: cada carpeta desarrolla un paquete independiente hasta la integración final coordinada.


## 10. Concurrencia con las otras dos IA

Las tres IA pueden trabajar al mismo tiempo sobre `main`, pero cada una es propietaria exclusiva de su carpeta.

- Antes de publicar, actualiza tu copia local/remota de `main` y comprueba los cambios recientes.
- Tu commit solo puede contener rutas que comiencen por `2/`.
- Nunca uses force-push ni sobrescribas commits ajenos.
- Si otra IA publicó mientras trabajabas, integra primero los cambios nuevos de `main` y vuelve a publicar tu commit; conserva íntegramente sus carpetas.
- No edites un contrato compartido en las otras carpetas. Si propones cambiarlo, registra la propuesta dentro de tu carpeta y espera coordinación.
- No asumas que porque una carpeta ajena está vacía o incompleta puedes trabajar en ella.

## 11. Prioridad inmediata

Consulta `docs/AUDITORIA_PROPIEDAD_Y_RECURSOS_OWN-02-01.md` y el estado de `OWN-02-01`; no repitas controles ya ejecutados salvo que haya cambios de manifiestos, imports, recursos o workflows. Completa los subcontroles pendientes (transitivas, procedencia de tablas, normalización Unicode propia y CI) sin instalar ni borrar paquetes. El segmentador inicial está en `src/grapheme-segmentation.ts`; continúa ampliando DATA-03 con léxicos internos trazables por variante y corpus propios auténticos revisados; distingue tokens ortográficos, sílabas, unidades eojeol, candidatos léxicos y tramos no resueltos. No conviertas una semilla léxica en cobertura lingüística ni abras interpretación. Después retoma la prioridad P0. Consulta `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`, `docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md` y la matriz. La siguiente tarea debe contribuir a la obtención real de datos en los 30 idiomas: ampliar DATA-01/02/03 con estructura del libro canónico, palabras/unidades por escritura, recursos propios y corpus auténticos revisados por variantes; luego cubrir léxico/morfología, diálogo, acciones, tiempo/espacio y discurso con métricas por idioma. No ampliar la interpretación hasta superar ambas puertas de adquisición 30/30. No te limites a planificar: entrega extracción funcional, pruebas y métricas.


## 12. Gobierno del desarrollo integral
Lee docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md antes de tareas nuevas. Las tres carpetas son el espacio completo del programa. Implementa responsabilidad, adaptadores, fixtures, pruebas y documentación de tu área. Independencia significa propiedad exclusiva y no imports cruzados, no desconexión. Coordina mediante contratos versionados. En Área 2, la adquisición 30/30 es P0 y bloquea la interpretación. Los 870 pares de traducción son un objetivo separado y posterior; no sustituyen las puertas de adquisición. Sigue G0–G6.


## 13. Inventario maestro obligatorio — no trabajar solo con el plan resumido
Antes de elegir cualquier tarea, leer `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`, `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md` y `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`. El inventario maestro define el alcance completo compartido; el backlog técnico define tu desglose propietario. Continuar el primer pendiente de mayor prioridad que no dependa de una decisión bloqueada. Mantener sincronizada la copia maestra en las tres carpetas cuando se acuerden cambios transversales. No marcar una capacidad como validada sin pruebas y evidencia. Si se descubre una característica nueva, añadirla con ID estable, responsable, dependencias y aceptación antes de implementarla.


## 14. Continuidad vigente — DATA-13 y siguiente prioridad P0 (2026-12-01)

Paquete Área 2 actual: 0.12.46. DATA-13 ya implementa y conecta la recepción separada de la familia orthography-unicode. El escáner procesa recursos lexicon y orthography-unicode desde los 30 manifiestos. Inventario de Área 1 verificado: 60 JSONL léxicos / 1.440 entradas (core 16 e expanded 32 por idioma) y 30 JSONL ortográficos / 180 muestras (seis tipos por idioma). Los 90 recursos son AI-assisted y pending-native-speaker-review; no equivalen a corpus humano ni gold.

CI verificada sobre commit f3d440f: build/typecheck Área 2 correcto, 818/818 pruebas de Área 2 aprobadas, prueba viva de los 90 recursos aprobada e integración real 2→3 aprobada. El workflow cruzado permanece rojo por tests de Área 1 (integridad CLDR/UCD) y Área 3 (zh-Hans); no tocar esas carpetas.

Al recibir la instrucción «continúa», antes de escribir vuelve a revisar HEAD de main y los documentos obligatorios. Próximo trabajo dentro de 2/:
1. Auditar qué recursos nuevos de otras familias aparecen en los manifiestos de Área 1; nunca suponer que siguen siendo 3 recursos por paquete.
2. Si hay recursos propios publicados, inspeccionar esquemas y procedencia, crear un parser separado por familia y conectarlo al intake local con redacción de contenido.
3. Si no hay recursos reales de otra familia, no inventar corpus ni declarar aumento de cobertura. Continuar endureciendo adquisición/observabilidad y documentar el bloqueo real.
4. Conseguir corpus originales y revisión competente; los borradores AI-assisted siguen pending.
5. Mantener la secuencia P0: recepción/adquisición 30 idiomas y 97 variantes, revisión, extracción integral gold, y solo después interpretación. G-DATA-30 y G-EXTRACT-30 siguen 0/30 completos; la interpretación no puede comenzar.

Inventario actual: 2/14 familias con recursos estructurales, 30/97 tags base, 67 variantes pendientes, 0 documentos de corpus literario/dialogal humano recibidos por el intake. No sumes muestras o fixtures sintéticas a datos humanos. El test vivo actual se llama tests/area1-live-lexicon-ingestion.test.mjs aunque también cubre orthography-unicode; renombrarlo requiere preservar la ruta/función existente o actualizar todas las referencias con prueba.


## 15. Continuidad DATA-15 — borradores lexicon-v0.3.0 no registrados (2026-12-01)

Área 2 implementa DATA-15 para auditar por separado los 30 JSONL v0.3.0/960 filas que Área 1 mantiene fuera de manifest.resources. El parser propio verifica el índice, rutas exactas, UTF-8, tamaño, Git blob SHA-1, SHA-256, esquema, IDs, autoría assistant-generated-original-draft, política no-third-party-dataset-used y estado pending-native-speaker-review. Reutiliza solo conceptIds validados por DATA-12 para comparar con 48 conceptos activos por idioma; marca comparison complete solo si verifica los 30. El resultado aparece en la CLI como auditoría no registrada y no incrementa los recursos/entradas activos ni corpus humano.

Al continuar, revisar primero HEAD/CI. Preservar esta separación. No activar v0.3.0 hasta que haya revisión lingüística competente y acuerdo del dueño de Área 1; no llamar gold o humano a los borradores AI-assisted. La prioridad P0 sigue siendo recibir corpus original propio, con procedencia, derechos y revisión, por idioma/variante, y demostrar extracción antes de interpretación. G-DATA-30 y G-EXTRACT-30 siguen 0/30.


## DATA-15.1 — comprobación real de referencias a manifiestos (2026-12-01)

Se reforzó el criterio de verificación: el auditor ya no se basa solo en packageManifestReference=false declarado por el índice. El CLI pasa las rutas reales de manifest.resources de los 30 paquetes; el parser comprueba que cada lista sea válida y canónica y contrasta la ruta relativa de cada JSONL v0.3.0 contra la lista efectiva del manifiesto correspondiente. Rechaza referencias activas y rutas con segmentos vacíos, . o .., barras invertidas, esquemas/drive o rutas absolutas.

El resultado incluye manifestReferenceCheckStatus, manifestReferenceCheckedLanguageCount y activeManifestDraftReferenceCount. Solo se emite verified-unregistered-draft si hay 30/30 comparaciones activas de conceptId y 30/30 comprobaciones de rutas de manifiesto. Un inventario incompleto pasa a partial-unregistered-draft; el escaneo global queda partial. Se añadieron pruebas para referencia real, ruta no canónica y manifiesto ausente.


## DATA-15.1 — cierre CI y auditoría viva del paquete 0.12.58 (2026-12-01)

Código verificado en el commit f4fa8e2d (paquete 0.12.58): typecheck/build de Áreas 2 y 3 correcto; suite de Área 2 **867/867**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586991103. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586991090. Aunque el workflow global concluyó failure por suites externas, los pasos de Área 2 y las pruebas de integración cruzada finalizaron en verde.

La auditoría viva del registro v0.3.0 verificó los 30 archivos/960 filas, 48 conceptId activos por idioma, 30/30 comparaciones sin solapamiento y las rutas reales de manifest.resources de 30/30 paquetes; referencias activas a los JSONL de borrador: **0**. Un manifiesto incompleto o una ruta no canónica deja el resultado partial/blocked; no puede elevarse a verified-unregistered-draft.

Fallos externos del workflow cruzado: Área 1, tests 320, 961 y 963 (comprobaciones de archivos de referencia); Área 3, test 601 (expectativa textual del catálogo de idiomas). No se modificaron archivos fuera de 2/ para esta entrega.

**Cobertura de producto sin cambios:** los 960 borradores siguen assistant-generated-original-draft y pending-native-speaker-review, fuera de manifest.resources. Los recursos activos anteriores (1.440 filas léxicas y 180 muestras ortográficas) también siguen pendientes de revisión nativa. Corpus literario/dialogal humano recibido: 0. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; interpretación BLOQUEADA.


## OWN-02-02 — migración Unicode reversible de consumidores (paquete 0.12.62, 2026-12-01)

Se añadieron migraciones de la vista Unicode propia en pronoun-antecedents.ts, narrative-object-event-mentions.ts, literary-narrative-provider.ts, narrative-action-relation-candidates.ts, narrative-action-relation-review.ts, narrative-action-relation-graph.ts, implicit-subject-candidates.ts y verbal-ellipsis-candidates.ts. Sumados a entity-mentions.ts y reviewed-descriptive-references.ts, hay **10 consumidores** que usan project-unicode-view.ts para claves/validación. En implicit-subject-candidates.ts los patrones se ejecutan sobre una vista reversible por oración y cada coincidencia se remapea al texto fuente mediante originalStarts/originalEnds; se mantienen offsets UTF-16 y evidencia literal. En verbal-ellipsis-candidates.ts se migraron las claves de preposición; la búsqueda de superficie sigue usando regex Unicode.

**Validación CI del paquete 0.12.62 (commit de versión 70c3dbc):** typecheck/build correcto; Área 2 **884/884**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590443849. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590443838. Los workflows globales concluyeron failure por pruebas externas a Área 2: Área 1 tests 320/961/963 (referencias XML/UCD) y Área 3 test 601 (contrato/catálogo regional). Los pasos de Área 2 y las integraciones concluyeron en verde.

**Pendiente técnico Unicode:** narrative-graph-envelope.ts sigue comparando excerpt/actionPhrase con NFC/case-fold del runtime porque el envelope no transporta el idioma del documento. No se sustituye esa comparación hasta ampliar el contrato y las pruebas de ambos productores. También quedan conversiones minúsculas auxiliares en relative-clause-candidates.ts y etiquetas de clase/identificadores; no se clasifican como case-fold lingüístico. La vista del proyecto es un subconjunto canónico explícito: no es NFC/NFD completo, CaseFolding completo ni UAX #29.

**P0 sin cambios:** 30 idiomas/97 variantes declaradas; recursos de corpus literario/dialogal humanos recibidos = 0; G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; interpretación bloqueada. Los léxicos activos y los borradores v0.3.0 siguen AI-assisted/pending-native-speaker-review, no equivalen a corpus humano ni gold.


## OWN-02-02.3 — cierre CI de las migraciones Unicode reversibles (paquete 0.12.62, 2026-12-01)

Se confirmó el siguiente inventario de consumidores con project-unicode-view.ts: entity-mentions.ts, reviewed-descriptive-references.ts, pronoun-antecedents.ts, narrative-object-event-mentions.ts, literary-narrative-provider.ts, narrative-action-relation-candidates.ts, narrative-action-relation-review.ts, narrative-action-relation-graph.ts, implicit-subject-candidates.ts y verbal-ellipsis-candidates.ts (claves de preposición). En implicit-subject-candidates.ts la vista se construye por oración y las coincidencias se mapean de vuelta a los offsets UTF-16 originales. En verbal-ellipsis-candidates.ts se migran las claves de preposición, pero la búsqueda literal sigue usando regex Unicode.

**CI del código incluido en 0.12.62 (commit previo a la documentación final):** build/typecheck de las áreas 2 y 3 correcto; Área 2 **884/884**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590293491. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590293450. El resultado global concluyó failure por tres pruebas externas de Área 1 (320, 961, 963: validación de recursos XML/UCD) y un test de Área 3 (601: contrato/catálogo de códigos regionales). Los pasos de Área 2 y las integraciones terminaron en verde.

**Deuda restante:** narrative-graph-envelope.ts sigue comparando excerpt/actionPhrase con NFC+case-fold del runtime. El envelope no recibe ni serializa el idioma de origen del documento; migrarlo correctamente requiere un cambio versionado del contrato y pruebas en ambos lados, no una inferencia silenciosa. También quedan conversiones de minúsculas auxiliares/identificadores y regex de búsqueda, que no son equivalentes a una normalización lingüística completa.

La vista propia sigue siendo un subconjunto canónico explícito: no declara NFC/NFD total, CaseFolding completo, reordenación canónica completa ni UAX #29 completo. OWN-02-01 sigue parcialmente cerrada por la ausencia de lockfile para transitivas y por la falta de expedientes independientes de procedencia/revisión para las tablas. OWN-02-02 continúa en progreso.

**Prioridad P0 sin cambios:** no hay corpus literario/dialogal humano recibido; G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; los 1.440 recursos léxicos activos, 180 muestras ortográficas y 960 borradores v0.3.0 siguen AI-assisted/pending-native-speaker-review. Interpretación BLOQUEADA.


## 16. Continuidad DATA-16 — siguiente trabajo de adquisición (2026-12-01)

Paquete Área 2: 0.12.63. La auditoría de manifiestos de Área 1 sobre el HEAD base verificó 30/30 manifiestos, 97 variantes y 90 recursos: 60 `lexicon` + 30 `orthography-unicode`; cero recursos `literary-corpus`, `dialogue-corpus` y `gold-evaluation`. No asumir que seguirán siendo exactamente tres por paquete: el intake enumera por recurso y variante toda familia no implementada y la clasifica como `partial`, sin leer contenido ni abrir puertas.

DATA-16 no crea cobertura lingüística: G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30 integral. Los recursos lexicon/orthography siguen AI-assisted y pendientes de revisión nativa. Corpus narrativo/dialogal humano recibido = 0. La interpretación permanece BLOQUEADA.

Siguiente paso obligatorio: recibir originales creados dentro del proyecto por autores humanos, por idioma y variante, en staging privado de Área 1; verificar autoría, titularidad, privacidad, hash y firmas reales de creador/revisores con claves privadas fuera de Git; auditar cada familia y cada manifiesto; procesar únicamente literary-corpus/dialogue-corpus/gold-evaluation con parsers propios aprobados; después medir extracción por idioma/variante/familia. No completar con datos externos, traducciones, textos generados presentados como humanos ni fixtures sintéticas. No tocar carpetas 1/ o 3/.


### DATA-16.1 — estado de verificación (2026-12-01)

La salida pública por variante normaliza los contadores de familia y evita diferencias de prototipo. El commit correctivo `97056365811b395e11904208a8f1d48f5c7ef54b` pasó build/typecheck, la suite de Área 2 (885/885) y la integración Área 2→3 (15/15). Los workflows globales muestran fallos en suites de otras carpetas; no modificar Áreas 1 ni 3 desde esta continuidad. Cobertura empírica sigue 0/30 y la interpretación permanece bloqueada.


## 17. Continuidad DATA-17 — el asistente crea el material QA que haga falta (2026-12-01)

El propietario aclaró que cualquier material o herramienta necesaria debe crearse dentro del propio proyecto. Área 2 creó un paquete de QA original asistido por IA en `data/assistant-generated-corpus-pilot/`: 291 documentos, 30 idiomas base, 97 tags, tres muestras por tag (fiction/memoir/dialogue), con SHA-256, procedencia explícita y auditor propio. No es contenido de terceros.

Regla innegociable: todas las filas son `assistant-generated-original-draft`, `humanAuthored:false`, `pending-native-speaker-review`, `not-gold`, `non-human-empirical` y `productIntakeEligible:false`. Las variantes regionales reciben texto neutral de su idioma base; no hay prueba dialectal o revisión nativa. No copiarlas al intake productivo ni sumarlas a las puertas. La existencia de archivos de QA no satisface las dependencias humanas de G-DATA-30 ni la evidencia gold/humana exigida por G-EXTRACT-30.

Ejecutar `npm --prefix 2 run audit:assistant-corpus`. El auditor verifica el registro, el número de variantes/documentos, checksums, procedencia, escritura/dirección y spans UTF-16 ejecutando el observador propio de Área 2. Registra por variante el estado complete/partial y unidades no procesadas, sin imprimir texto. Ficha: `docs/DATA_17_ASSISTANT_GENERATED_CORPUS_PILOT_30_97.md`.

En futuras sesiones, no pedir al propietario que prepare fixtures, muestras o herramientas de QA que pueden generarse originalmente dentro del proyecto. Sí mantener pendiente y explícita cualquier tarea que dependa realmente de autoría humana, revisión nativa competente, adjudicación o firmas reales: no falsificarla ni reemplazarla por IA. La fase de interpretación sigue BLOQUEADA hasta superar las puertas oficiales.


### DATA-17.2 — evidencia CI y continuidad (2026-12-01)

El paquete 0.12.64 con el ID de dataset y checksum corregidos pasó build/typecheck, Área 2 889/889, integración 2→3 15/15 e integración cruzada 21/21. Las suites globales tienen fallos ajenos en Área 1 (tests 320, 970, 972) y Área 3 (557, 562, 581, 616); no modificar esas carpetas desde Área 2. El corpus sigue AI-assisted, neutral por variante, no humano y no gold. Nunca copiarlo al intake productivo ni abrir las puertas P0. Al continuar, ejecutar `npm --prefix 2 run audit:assistant-corpus` y conservar las métricas complete/partial por variante.


## 18. Continuidad DATA-18 — señales numéricas y QA siempre en CI (2026-12-01)

Paquete actual: 0.12.65. DATA-18 amplió el QA original asistido por IA con ocho familias de dígitos, 291 marcadores numéricos y validación exacta de spans para grafemas, citas, delimitadores y números. El auditor contiene un mapa cerrado idioma→sistema previsto y debe rechazar discrepancias entre código, registro y filas.

Ejecutar manualmente `npm --prefix 2 run audit:assistant-corpus`. Los workflows `.github/workflows/area-2-3-integration.yml` y `.github/workflows/areas-1-2-3-integration.yml` ya ejecutan este mismo comando automáticamente después de la suite de Área 2. Reporte CI: `2/reports/assistant-generated-corpus-pilot-30-97-2026-12-01.json`; ficha: `docs/DATA_18_DIGIT_SYSTEMS_AND_SPAN_AUDIT_30_97.md`.

Último resultado validado: Área 2 891/891; auditor 30/30 idiomas, 97/97 variantes, 291/291 documentos completos, 80.472 spans UTF-16, 291/291 candidatos numéricos con sistema esperado; integración 2→3 15/15 y cruzada 21/21. Los cinco fallos de Área 3 y cuatro de Área 1 son externos y no autorizan modificar esas carpetas desde esta continuidad.

El paquete es QA, no corpus humano/gold. No sumarlo a intake ni abrir G-DATA-30/G-EXTRACT-30. Próxima tarea: ampliar QA a señales Unicode y puntuación más adversariales (marcas combinantes, ZWJ, emoji, números mixtos, pares de comillas y escrituras RTL) con casos propios, mantener CI automática y documentar cualquier parcial. En paralelo, continúa pendiente adquisición real de originales humanos internos y revisión competente por idioma/variante. La interpretación sigue BLOQUEADA.


### DATA-18.1 — regresiones numéricas y continuidad (2026-12-01)

Paquete Área 2: **0.12.66**. La suite ahora contiene casos de sistemas numéricos mezclados, comprobación de offsets después de un emoji y preservación del rango no procesado cuando se agota el presupuesto. Evidencia CI: Área 2 **893/893**, auditor success, integración 2→3 **15/15**, cruzada **21/21**. Workflows: #46700112719 y #46700112656. Reporte: `reports/DATA-18-1-mixed-numeral-regressions-CI-2026-12-01.json`.

Las siete fallas actuales de Área 3 (564, 568, 571, 584, 593, 597, 627) y las tres de Área 1 (320, 974, 976) no forman parte del trabajo de Área 2. No modificar esas carpetas por esta continuidad.

Siguiente trabajo de Área 2: continuar construyendo pruebas adversariales propias para Unicode, puntuación, citas, mixed-script, longitudes grandes y límites de recursos; medir offsets/omisiones y resultados complete/partial por cada tag. No afirmar validez dialectal. No promover QA AI-assisted a corpus humano ni gold. G-DATA-30 y G-EXTRACT-30 siguen 0/30; interpretación bloqueada.


## 19. Continuidad DATA-19 — Unicode adversarial 97 variantes (2026-12-01)

Paquete actual: **0.12.67**. El auditor `npm --prefix 2 run audit:assistant-corpus` incluye 97 sondas adversariales de Unicode. Las sondas verifican combinantes por escritura, dakuten japoneses (U+3099/U+309A/U+FF9E/U+FF9F), Hangul Jamo, conjunciones índicas, ZWJ/emoji, banderas RI, keycap, citas, CRLF/U+2028/U+2029, controles bidi, números y malformed surrogate. Scalar spans, grapheme clusters y script runs deben cubrir el texto exactamente, sin huecos ni solapamientos.

CI de Área 2 del commit `f9f8e8548164f9f514dba87ba91ed8aa159439a4`: build success, 893/893, auditor success, 97/97 probes complete y 0 partial. Reporte: `reports/DATA-19-adversarial-unicode-stress-97-2026-12-01.json`; ficha: `docs/DATA_19_ADVERSARIAL_UNICODE_STRESS_30_97.md`.

El build de Área 3 falla independientemente en `src/multilingual-corpus-readiness.ts` (líneas 176/180/182, referencias possibly undefined). No modificar Área 3 ni Área 1 desde esta continuidad. Gracias a los gates separados, el resultado de Área 2 y su auditor se ejecutan y reportan aunque otra área falle.

Próximo trabajo de Área 2: extender probes de puntuación/segmentación, límites de presupuesto y recuperación parcial por tag; revisar cobertura de unidades textuales en escrituras no separadas por espacios, sin fingir que el algoritmo actual es completo UAX #29. Cualquier caso no resuelto debe quedar visible como partial/omission. No convertir QA AI-assisted en corpus humano/gold ni abrir interpretación. G-DATA-30 y G-EXTRACT-30 siguen 0/30.


## 20. Continuidad DATA-20 — candidatos ortográficos y unresolved por variante (2026-12-01)

Paquete actual: 0.12.68. El auditor ejecuta una sonda de unidades por cada uno de los 97 tags. Usa sondas específicas para no-space zh/ja/th, eojeol coreano, sílabas vietnamitas y texto del paquete QA para los demás idiomas. Verifica reconstrucción literal y spans completos. Si un léxico no reconoce una secuencia, la salida debe conservarla como unresolved-script-run, no inventar palabras.

Última evidencia CI [#46703475239](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46703475239): Área 2 build success, 893/893, auditor success, 97/97 complete, 0 partial, 1.709 candidatos, 11 unresolved y 3.607 spans. Reporte: reports/DATA-20-text-unit-probes-97-2026-12-01.json; ficha: docs/DATA_20_TEXT_UNIT_ACQUISITION_PROBES_97_VARIANTS.md.

No llamar palabras validadas a orthographic-token-candidate; no llamar palabras confirmadas a sílabas vietnamitas o eojeol coreanos; las coincidencias zh/ja/th son lexicón provisional. Las variantes regionales reutilizan texto neutral y no reciben validación dialectal. Los workflows globales siguen con fallos externos de Área 1/3; no reparar esas carpetas desde esta continuidad.

Siguiente trabajo: medir cobertura/unresolved por casos propios y por escritura, ampliar material provisional solo con procedencia transparente y mantener CI. No abrir interpretación, no copiar QA al intake y no modificar G-DATA-30/G-EXTRACT-30 con fixtures.


## 21. Continuidad DATA-21 — presupuesto y cola pendiente por variante (2026-12-01)

Paquete actual: **0.12.69**. Cada uno de los 97 tags ejecuta las sondas completas y otra pasada con \`maxUnits: 1\`. La pasada limitada debe dejar exactamente una unidad, estado \`partial\` y una cola literal cuyo inicio coincide con \`firstUnit.end\`. No sumar la cola a processedTextUnits ni descartarla.

Evidencia CI [#46704554145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46704554145): Área 2 build success, 893/893, auditor success; 97 complete + 97 partial intencionales; 9.672 unidades UTF-16 no procesadas y 97 spans de prefijo correctos. Reporte: \`reports/DATA-21-text-unit-budget-97-2026-12-01.json\`; ficha: \`docs/DATA_21_TEXT_UNIT_BUDGET_97_VARIANTS.md\`.

La compilación de Área 3 sigue fallando en su módulo \`multilingual-corpus-readiness.ts\`; no modificar Área 3 desde esta continuidad. Las pruebas y métricas de Área 2 están aisladas y visibles.

Siguiente trabajo: probar presupuestos de grafemas/puntos de código/citas/números por variante con la misma exigencia de cola literal; revisar que ningún span exceda el límite. Mantener unresolved explícito. No sumar muestras sintéticas a G-DATA-30 o G-EXTRACT-30. No iniciar interpretación.


## 22. Continuidad DATA-22 — presupuestos parciales en todas las capas (2026-12-01)

Paquete actual: **0.12.70**. El auditor ejecuta tres pruebas de presupuesto por cada uno de los 97 tags: \`maxGraphemes:1\`, \`maxQuoteMarks:1\` y \`maxCandidates:1\`. Cada capa debe devolver \`partial\`, \`processedTextUnits\` igual al inicio de \`unprocessedRange\`, final en la longitud del texto y preservación literal de la cola. Citas conservan apertura \`open-at-budget\`; números preservan primer candidato y siguiente secuencia pendiente.

CI [#46705341634](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46705341634): build Área 2 success, suite 893/893, auditor success; grafemas 97/97 partial con 14.578 unidades pendientes; citas 97/97 partial con 9.215; números 97/97 partial con 194. Unidades DATA-21: 97/97 partial con 9.672. Procesamiento completo DATA-20: 97/97 complete.

Reporte: \`reports/DATA-22-layer-budgets-97-2026-12-01.json\`; ficha: \`docs/DATA_22_LAYER_BUDGETS_97_VARIANTS.md\`. La compilación de Área 3 continúa fallando fuera de esta carpeta; no tocar esa área desde esta continuidad.

Siguiente trabajo: aplicar presupuestos en puntos de código/grafemas combinantes y entradas largas, anidar citas y agrupar varios números/separadores; comprobar que ningún corte divide surrogate, grafema ni delimitador y siempre registrar la cola literal. No elevar fixtures a corpus humano ni abrir interpretación.

## 23. DATA-24 — regresiones avanzadas de límites por las 97 variantes (2026-12-01)

Paquete: **0.12.72**. La suite `tests/source-acquisition-boundary-regressions.test.mjs` recorre los 97 tags BCP 47 del registro y añade cinco pruebas: límites de CRLF, variation selectors, ZWJ, indicadores regionales y enlaces índicos; citas anidadas completas y con presupuesto; números mixtos y varios separadores; lectura escalar limitada tras emoji; y grafemas en textos largos.

La batería ejecuta 1.067 pasadas de extractores sobre fixtures sintéticos originales (97 tags × 11 pasadas), sin añadir texto al JSONL ni al intake. Exige offsets UTF-16 coherentes, prefijos verificables y colas literales exactas en estados `partial`.

CI [Área 2→3 #46707402776](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46707402776): build/typecheck Área 2, suite Área 2, auditor 30/97 e integración real 2→3: **success**. La suite de Área 3 terminó en failure independiente de esta entrega; no se modificó esa área.

Esto verifica límites del software, no entrada de datos literarios humanos, revisión nativa, cobertura dialectal ni gold. G-DATA-30 = **0/30**, G-EXTRACT-30 integral = **0/30**, documentos humanos recibidos = **0**, gateEffect = `none`, interpretación **BLOQUEADA**. No promover fixtures a manifiestos productivos.

Siguiente prioridad: auditar bytes, codificación, offsets y procedencia de originales propios cuando sean recibidos, manteniendo separados QA sintético, documentos humanos, revisión y gold.

## 24. DATA-25 — auditoría tipográfica de borradores propios (2026-12-01)

Paquete actual: **0.12.73**. Área 2 incorpora `source-punctuation-observations.ts`, una tabla tipográfica interna explícita y parcial, y `scripts/audit-own-punctuation-drafts.mjs`. El auditor lee tres colecciones no registradas de Área 1 y valida integridad real de archivos antes de ejecutar el observador:
- 180 muestras base (30 × 6 tipos).
- 372 muestras para 62 variantes compatibles (6 tipos por variante).
- 30 muestras Hant independientes (5 variantes × 6 tipos).

Total: **582 muestras / 97 tags / 30 idiomas base**. Se verifica UTF-8 estricto, ausencia de BOM, LF final, byteLength, SHA-256, JSONL, codePoints, IDs, tags, scripts, dirección, seis tipos y correspondencia exacta con `targetVariantTags` de los 30 manifiestos.

Ejecutar: `npm --prefix 2 run audit:own-punctuation-drafts`. El informe solo contiene métricas y no reproduce `text` ni `noteEs`. El comando es de solo lectura respecto a los datos fuente y no modifica manifiestos.

CI [#46711320115](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46711320115): Área 2 build success, suite **909/909**, auditor QA 30/97 success, Área 3 **1259/1259** e integración 2→3 **15/15**. Evidencia funcional: `docs/DATA_25_OWN_PUNCTUATION_DRAFT_AUDIT_30_97.md`.

No llamar a estas muestras datos humanos ni corpus empírico. Autoría assistant-generated-original-sample, revisión nativa pending, derechos pending, packageIntegration false y productIntakeEligible false. Las variantes regionales comparten texto base y no prueban regionalismos; las cinco variantes Hant tienen borradores separados.

G-DATA-30 = **0/30**; G-EXTRACT-30 integral = **0/30**; corpus humano recibido = **0**; gateEffect = `none`; interpretación **BLOQUEADA**. No registrar los borradores en manifests ni promoverlos a literary/dialogue/gold corpus.

## 25. DATA-26 — workspace privado para originales reales (2026-12-01)

Paquete **0.12.74**. El hueco previo a la ingesta firmada era la recepción local antes de que Área 1 registre un recurso en `manifest.resources`. Se añade un staging privado y un preflight de solo métricas en `scripts/prepare-original-source-intake.mjs` y `scripts/audit-original-source-intake.mjs`.

Ejecutar:
- `npm --prefix 2 run prepare:original-intake`
- `npm --prefix 2 run audit:original-intake -- --project-id ID`

El workspace `2/.private-source-intake/` está ignorado por Git. Organiza **30 idiomas, 97 tags, 2 familias (literary/dialogue) y 194 slots vacíos**. No genera textos. El preflight valida los manifiestos vigentes, UTF-8, bytes, SHA-256, metadatos y JSONL, y ejecuta el importador real de corpus; informa solo métricas y estados.

Ninguna entrada se considera autenticada por estar en staging. `pending-human-review` requiere revisión independiente; `pending-signature-verification` requiere el importador Ed25519 existente. El preflight nunca modifica manifests ni puertas oficiales.

CI [Área 2→3 #46714559310](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46714559310): build Áreas 2/3 success; Área 2 **918/918**; auditor QA success; Área 3 **1275/1275**; integración 2→3 **15/15**. Cruzada #46714559329: builds 1/2/3 success, Área 2 918/918, Área 3 1275/1275, integración 1→2→3 21/21; Área 1 falló únicamente en tests 320/1002/1004 de XML/UCD/hash/licencia.

Ficha: `docs/DATA_26_PRIVATE_SOURCE_INTAKE_WORKSPACE_30_97.md`. La plantilla vacía no es recepción; hasta que se incorporen originales humanos internos y pasen revisión/firma, G-DATA-30 0/30, G-EXTRACT-30 0/30 y la interpretación continúa BLOQUEADA.

## 26. DATA-27 — impedir reutilización entre variantes (2026-12-01)

Paquete **0.12.75**. El preflight de recepción ahora compara los 194 slots y bloquea todos los tags afectados si detecta un `sourceId` repetido entre tags BCP 47 o SHA-256 de texto idéntico entre tags, aunque los identificadores sean diferentes. Esto evita contar un mismo texto/fuente como adquisición independiente de dos variantes.

El informe pasa a versión **0.2.0** y emite únicamente contadores de grupos/slots en conflicto, nunca `sourceId`, hashes del texto ni manuscritos. Se añaden pruebas negativas para ambos tipos de duplicación. No se rechaza que el mismo autor interno escriba en varios idiomas: se contrasta identidad de la fuente, no del autor.

Ficha: `docs/DATA_27_CROSS_VARIANT_SOURCE_UNIQUENESS.md`. Este control no detecta paráfrasis/traducciones encubiertas ni autentica autoría/competencia/derechos; siguen necesarias revisión humana independiente y firmas Ed25519. No abre puertas P0.

**CI DATA-27:** workflow Área 2→3 #46717402787 aprobado: Área 2 **920/920**, auditor QA success, Área 3 **1294/1294** e integración 2→3 **15/15**. Workflow cruzado #46717402704: builds 1/2/3 success, Área 2 920/920, Área 3 1294/1294 e integración 1→2→3 21/21; Área 1 falló tests 320/870/1009/1011. No corresponden a Área 2. G-DATA-30 y G-EXTRACT-30 no se modifican.
## 27. Continuidad DATA-28 — unicidad del resourceId y estado real del catálogo (2026-12-01)

El preflight DATA-28 (paquete 0.12.76, informe 0.3.0) exige `resourceId` no vacío y bloquea todos los slots cuando una identidad de recurso se reutiliza entre tags BCP 47. Mantiene además los controles DATA-27 de sourceId y texto literal repetidos. Consulta `docs/DATA_28_CROSS_VARIANT_RESOURCE_ID_UNIQUENESS.md` y las pruebas `tests/original-source-intake-workspace.test.mjs`. El informe solo entrega métricas/estados, no IDs, hashes de texto ni manuscritos.

Auditoría read-only del registro y los 30 manifiestos de Área 1: 30 paquetes, 97 tags, 90 recursos declarados (3 por paquete: lexicon core/expanded y orthography-unicode); los 90 tienen revisión pending y variantTags limitado al idioma base. No se encontró otra familia de recursos. No modificar Área 1 desde esta carpeta ni tratar esas muestras como corpus humano/gold.

Al continuar, consultar HEAD de main y el estado CI exacto posterior a DATA-28. No afirmar typecheck/build/tests aprobados sin ejecución. G-DATA-30 y G-EXTRACT-30 siguen 0/30; corpus literario/dialogal humano recibido 0; interpretación BLOQUEADA. La tarea P0 pendiente es conseguir originales internos reales por cada tag/familia, completar procedencia/derechos/privacidad, revisión humana independiente, registro autorizado en Área 1 y luego ingesta Ed25519 en Área 2. Mantener vacíos y not-received los slots sin original. No generar texto para fingir corpus ni importar contenido/software de terceros.
## 28. Continuidad DATA-29 — detectar IDs declarados aunque falle el payload (2026-12-01)

DATA-29, paquete 0.12.77, corrige el orden de detección en el preflight privado. Todo resourceId parseable y no vacío se registra en memoria en cuanto se lee resource.json, antes de validar bytes, hash, estructura o llamar al importador. Así, un recurso inválido con ese ID también bloquea otra variante que pretenda reutilizarlo. Prueba específica: primer tag con SHA-256 incorrecto y segundo tag con mismo resourceId, pero payload/sourceId/texto distintos; ambos slots quedan blocked. Ficha: docs/DATA_29_RESOURCE_ID_CLAIM_BEFORE_VALIDATION.md.

El importador principal sigue exigiendo byteLength y SHA-256 obligatorios y exactos; no duplicar ni debilitar esa verificación. Los IDs no se escriben en los informes. Consultar CI del HEAD exacto antes de declarar aprobado build/typecheck/tests.

La situación empírica no cambia: G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus literario/dialogal humano recibido 0, interpretación BLOQUEADA. Continuar con adquisición real y recepción de originales del proyecto por idioma/tag/familia; mantener not-received sin fuente. No producir textos de IA para simular corpus y no integrar contenido/software de terceros.
## 29. Continuidad DATA-30 — resourceId único entre todos los slots (2026-12-01)

El paquete 0.12.78 amplía la unicidad de resourceId a cualquier par de slots distintos del staging privado, incluidas las dos familias literary-corpus y dialogue-corpus del mismo tag BCP 47. El informe 0.4.0 expone duplicateResourceIdGroupCount y duplicateResourceIdCount; conserva crossVariantDuplicateResource* como alias. DATA-27 mantiene su control de sourceId y texto exacto entre tags. Leer docs/DATA_30_RESOURCE_ID_UNIQUENESS_ACROSS_FAMILIES.md y ejecutar la prueba nueva en tests/original-source-intake-workspace.test.mjs.

La CI del HEAD DATA-30 debe consultarse antes de declarar build/typecheck/tests aprobados. La situación empírica sigue en G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA. No crear corpus de prueba para simular cobertura. Priorizar la recepción de originales internos reales, su revisión humana independiente y la ingesta firmada; no incorporar contenido ni programas funcionales de terceros.
## 30. Continuidad DATA-30.1 — claims de recurso sin payload (2026-12-01)

Paquete 0.12.79, informe 0.5.0. El preflight debe consultar resource.json cuando documents.jsonl esté vacío: si no hay resource.json, mantener not-received; si existe y declara resourceId no vacío, bloquear por payload ausente y registrar esa identidad para la comparación global entre slots. No inferir IDs ni modificar silenciosamente plantillas. Prueba: un slot declarado pero vacío y otro con el mismo ID y payload válido deben quedar ambos blocked. La ficha vigente es docs/DATA_30_RESOURCE_ID_UNIQUENESS_ACROSS_FAMILIES.md.

Consultar el CI del HEAD exacto antes de afirmar resultados de build/typecheck/tests. No ha cambiado la adquisición empírica: G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0; interpretación BLOQUEADA. Mantener los slots sin originales en not-received. No inventar contenido, corpus o servicios de terceros.
## 31. Continuidad DATA-30.2 — clasificar claims vacíos como blocked (2026-12-01)

Paquete 0.12.80, preflight 0.6.0. Si no hay documentos y no hay recursos declarados, el reporte es empty (CLI 3). Si hay un resource.json declarado con JSONL vacío y por ello algún slot bloqueado, el reporte global debe ser blocked (CLI 2), aunque documentCount sea cero. Si hay documentos en otros slots y problemas restantes, se conserva partial. No reducir un error de integridad a ausencia de adquisición.

La regresión exige 1 bloqueado + 193 not-received, status blocked, exitCode 2; la plantilla de 194 slots totalmente vacía mantiene empty/CLI 3. Revisar docs/DATA_30_RESOURCE_ID_UNIQUENESS_ACROSS_FAMILIES.md y CI del HEAD exacto antes de declarar aprobación. G-DATA-30 0/30, G-EXTRACT-30 0/30, corpus humano 0, interpretación BLOQUEADA.
## 32. Continuidad DATA-31 — resourceId declarado sin documents.jsonl (2026-12-01)

Paquete 0.12.81, informe 0.7.0. Cuando documents.jsonl no existe, consultar resource.json antes de clasificar el slot. Si existe y declara resourceId no vacío, registrar esa identidad y bloquear por payload ausente; las reutilizaciones del mismo ID en otros slots deben bloquearse globalmente. Si resource.json tampoco existe (aunque exista resource.template.json), conservar not-received. No tratar plantillas como claims ni ocultar declaraciones incompletas.

Ejecutar las dos regresiones DATA-31 en tests/original-source-intake-workspace.test.mjs. Leer docs/DATA_31_MISSING_JSONL_RESOURCE_DECLARATION.md. Consultar CI para el HEAD exacto antes de declarar build/typecheck/tests aprobados. No hay datos humanos nuevos: G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA. La siguiente prioridad material sigue siendo recibir originales internos propios, no añadir muestras sintéticas.
## 33. Continuidad DATA-32 — registrar identidad de filas antes de importar (2026-12-01)

Paquete 0.12.83, informe 0.9.0. sourceId y SHA-256 de text se deben reclamar antes de validar hash/bytes/metadata y antes de llamar al importador. El mapa no puede depender de ingestion.documents porque una carga que falla antes ocultaría sus identidades. Revisar recordDocumentIdentityClaims en scripts/audit-original-source-intake.mjs: solo escanea filas JSON parseables dentro de límites; sourceId/text deben satisfacer los límites/carácter del importador y los hashes deben calcularse con sha256Utf8 propio. Las identidades se ligan al slot/tag recibido y nunca se imprimen.

Ejecutar las dos regresiones DATA-32: hash inválido y resource.json ausente, ambos con sourceId/texto compartidos con otro tag. Ambos slots deben bloquearse; el reporte no expone valores. Ficha docs/DATA_32_PREIMPORT_SOURCE_TEXT_IDENTITY_CLAIMS.md.

Consultar CI del HEAD exacto antes de declarar typecheck/build/tests aprobados. No hay corpus humano nuevo: G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA. No rellenar los 30 idiomas con texto IA ni fuentes de terceros.


## 34. Continuidad DATA-33 — puntuación conectada al observador (2026-12-02)

Paquete 0.12.84; observador conjunto 0.5.0. El productor `observeNarrativePunctuation` se conecta a `observeNarrativeSourceSurface` como propiedad `punctuation`. La opción nueva `maxPunctuationMarks` propaga estado parcial y rango pendiente al resultado combinado. U+037E se clasifica como interrogación griega y U+003B ASCII continúa como separador.

Consultar `docs/SOURCE_PUNCTUATION_OBSERVATIONS-0.1.0.md` y `docs/SOURCE_SURFACE_OBSERVATIONS-0.5.0.md`. Ejecutar pruebas del agregado y de puntuación. No sumar ningún idioma por estas fixtures: RUNTIME-30 0/30, G-DATA-30 0/30, G-EXTRACT-30 integral 0/30; corpus humano 0; interpretación BLOQUEADA. Consultar CI del HEAD exacto antes de declarar validación.


## 35. Continuidad DATA-33 — corregir expectativa de versión detectada por CI (2026-12-02)

CI del commit anterior confirmó typecheck/build exitosos y encontró una única expectativa vieja en `tests/source-acquisition-gold-evaluation.test.mjs:341`: esperaba `sourceSurfaceVersion = 0.4.0`, mientras que el observador ya es 0.5.0. Se actualizó la expectativa a 0.5.0. Repetir suite y CI del commit correctivo antes de declarar validado el avance; no modificar otros contratos ni cambiar contadores de cobertura.


## 37. DATA-33 — validación CI final aprobada (2026-12-02)


## DATA-33 — CI final aprobada (2026-12-02)

El commit correctivo `2cceda1cda30b6702038cf02e08ebbf322677063` sincronizó la expectativa heredada `sourceSurfaceVersion = 0.5.0` en `tests/source-acquisition-gold-evaluation.test.mjs`. Workflow Área 2→3 #46780713665: **success**. Typecheck/build Área 2 y Área 3: success; suite Área 2: **936/936**, suite Área 3: **1411/1411**, auditoría QA sintético (30 códigos/97 variantes): success, integración real 2→3: **16/16**. Todas las suites indicadas finalizaron con 0 fallos. Evidencia: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46780713665

Los fixtures son sintéticos y no acreditan corpus humano, revisión nativa ni cobertura empírica. Las puertas no cambian: RUNTIME-30 0/30 aceptados, G-DATA-30 0/30, G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA. Próximo trabajo: nuevas señales de adquisición conectadas y medibles, sin empezar interpretación.


## 39. Continuidad DATA-34 — puntuación como familia trazable del lote (2026-12-01)

Implementados batch 0.2.0, JSONL ingestion 0.2.0, gold evaluation 0.3.0 y package 0.12.85. La familia `punctuation-mark` se cuenta por documento/variante y puede evaluarse por rol y span UTF-16 exacto. Presupuestos: `maxPunctuationMarks` y `maxPunctuationMarksPerDocument`; el agotamiento propaga estado parcial.

Revisar `docs/SOURCE_ACQUISITION_BATCH_0.2.0.md`, `docs/SOURCE_CORPUS_JSONL_INGESTION_0.2.0.md` y `docs/SOURCE_ACQUISITION_GOLD_EVALUATION-0.3.0.md`. Ejecutar CI del commit que contiene estos cambios. No incrementar contadores oficiales: RUNTIME-30 0/30, G-DATA-30 0/30, G-EXTRACT-30 0/30 integral; corpus humano 0; interpretación BLOQUEADA.


## 40. DATA-34 — CI posterior al merge (2026-12-02)


## DATA-34 — validación posterior al merge (2026-12-02)

Commit integrado en `main`: `874932223b305a3733e95682601fbfc0aea5b31f`. Paquete 0.12.85; lote 0.2.0; ingesta JSONL 0.2.0; evaluador gold 0.3.0.

**Resultados verificados en CI del commit integrado:**
- Typecheck/build de Áreas 1, 2 y 3: success.
- Suite de Área 2: **942/942 aprobadas, 0 fallidas**.
- Auditoría de paquetes originales de idiomas y verificación de muestras base: success.
- Ingesta local de recursos originales en Área 2: success.
- Auditoría de QA sintético (30 idiomas / 97 variantes): success; sus muestras siguen siendo sintéticas/no empíricas.
- Integración real Área 2 → Área 3: **16/16 aprobadas**.
- Integración cruzada Área 1 → Área 2 → Área 3: **23/23 aprobadas**.
- La suite de Área 3 queda **1413/1414**: un único fallo externo a esta carpeta en `3/tests/narrative-temporal-relation-candidates.test.mjs`, test `classifies explicit simultaneity markers for all 30 target languages`, marcador `ta` (tailandés), esperado 1 y actual 0. No se modificó Área 3 en DATA-34.

Workflows: [Área 2–3 #46783889830](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46783889830) y [contratos cruzados #46783889798](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46783889798). Ambos workflows aparecen globalmente `failure` exclusivamente por esa prueba de Área 3; sus etapas de Área 2 y las integraciones indicadas finalizaron en success.

**Puertas y evidencia empírica sin cambio:** RUNTIME-30 0/30 aceptados; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano literario/dialogal recibido 0; interpretación BLOQUEADA. DATA-34 traza signos ya extraídos; no convierte fixtures sintéticas en corpus humano/gold ni valida normas de puntuación por variante.


## 41. DATA-35 — recibir borradores regionales sin promoverlos (2026-12-02)


## DATA-35 — ingesta de candidatos léxicos regionales no registrados (2026-12-02)

Se añade `source-regional-lexical-draft-ingestion.ts` y se conecta a `scanArea1Packages` en `scripts/ingest-own-language-data.mjs`. El flujo local lee `1/data/own-language-packs/drafts/own-regional-lexical-variation-67-v0.1.0.jsonl`, deriva los 67 tags esperados de los 30 manifiestos y valida bytes exactos, SHA-256, UTF-8, JSONL, esquema, unicidad, alias nb/nn → no, script ISO 15924 y dirección. La salida pública del CLI está sanitizada y no contiene lemas ni ejemplos.

**Corte inspeccionado del lote real de Área 1:** 67 tags presentes / 30 códigos base representados; 65 candidatos con metadata de escritura/dirección utilizable; 2 filas bloqueadas (`nb-NO`, `nn-NO`) porque omiten `languageName` y contienen `scriptCodes: [null]`. El importador conserva las dos razones (`missing-or-invalid-language-name`, `invalid-script-codes`) sin inventar metadata ni reescribir la fuente. Estado esperado: `partial-unregistered-draft`.

Todos los registros siguen siendo borradores asistidos por IA: revisión nativa/regional, derechos y privacidad pendientes; no gold ni corpus empírico. El importador no modifica `manifest.resources`, mantiene `packageIntegration: false` y `gateEffect: none`. No se incrementa DATA-30, G-DATA-30, G-EXTRACT-30 ni RUNTIME-30.

Pruebas incorporadas: 8 pruebas del contrato regional y una integración del CLI sobre staging actual; además se comprueba `not-present` cuando el archivo regional falta. **CI del commit que incorpora DATA-35: pendiente de ejecución.**


## 42. DATA-35 — estado confirmado tras el merge

## DATA-35 — validación posterior al merge (2026-12-02)

**Commit integrado:** `344862aae0103b2c2e7fff0085cae95a63a090b4`  
**Versión Área 2:** 0.12.86  
**PR:** [#87](https://github.com/jmpixelapp-jpg/desarrollo/pull/87)

### Evidencia de CI del commit en main

- Build/typecheck Área 1: success.
- Build/typecheck Área 2: success.
- Suite Área 1: **1131/1131**, 0 fallidas.
- Suite Área 2: **951/951**, 0 fallidas.
- Auditoría de los 30 paquetes originales, comprobación de muestras base e ingesta de recursos locales: success.
- Auditoría de QA sintético (30 idiomas / 97 variantes): success. Sigue siendo evidencia técnica sintética, no corpus empírico.
- Build/typecheck Área 3: failure ajeno a DATA-35, con cuatro errores TypeScript en archivos de Área 3:
  - `3/src/narrative-document-continuity.ts:148` — TS2345, el tipo de destino se resuelve como `never`.
  - `3/src/narrative-pronoun-continuity-context.ts:63` — TS7006, parámetro `candidate` sin tipo.
  - `3/src/narrative-pronoun-dialogue-bridge.ts:90` — TS7006, parámetro `c` sin tipo.
  - `3/src/narrative-pronoun-dialogue-bridge.ts:100` — TS7006, parámetro `candidate` sin tipo.
- Por el fallo de compilación de Área 3, CI omite la suite e integración de esa área en estos dos workflows; no se presenta esa frontera como verificada en este commit.

### Resultado comprobable del lote regional recibido desde Área 1

- 67/67 tags regionales recibidos; 30/30 códigos base representados.
- 65 registros conservados como candidatos no registrados.
- 2 registros bloqueados: `nb-NO` y `nn-NO`; ambos omiten `languageName` y traen `scriptCodes: [null]`. Se informan ambas razones por fila; no se adivina ni corrige metadata fuente.
- Estado global: `partial-unregistered-draft`.
- La CLI no expone lemas, glosas, ejemplos ni texto fuente.

### Restricciones preservadas

Todos los registros siguen siendo borradores propios asistidos por IA, con revisión nativa/regional, derechos y privacidad pendientes; no son gold ni corpus empírico y no se integran en `manifest.resources`. `packageIntegration: false`; `gateEffect: none`.

**Puertas sin cambio:** RUNTIME-30 0/30; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA. El siguiente trabajo continúa en adquisición/recepción y validación original por idioma/variante. No iniciar interpretación por haber recibido estos candidatos.

## 43. Continuidad DATA-42 — adquisición explícita de eojeol coreanos (2026-12-02)

El perfil `ko` declara `space-delimited-orthographic-unit`. El extractor debe publicar los grupos separados por espacios como `eojeol-candidate`, conservar `eojeolCandidates` y su contador, y mantener los spans UTF-16 exactos. La familia se debe medir también en batch/variante, ingesta JSONL y evaluación gold; al agotarse el presupuesto, todas las capas dependientes deben reflejar parcialidad.

Revisar `docs/SOURCE_TEXT_UNITS-0.6.0.md`, `docs/SOURCE_SURFACE_OBSERVATIONS-0.7.0.md`, `docs/SOURCE_ACQUISITION_BATCH_0.5.0.md`, `docs/SOURCE_CORPUS_JSONL_INGESTION_0.3.0.md` y `docs/SOURCE_ACQUISITION_GOLD_EVALUATION-0.4.0.md`. Validar en CI del HEAD exacto; no declarar éxito por haber escrito tests.

Los eojeol son candidatos ortográficos, no análisis morfológico ni segmentación de palabras. Las fixtures propias no son corpus humano/gold. Mantener sin cambio RUNTIME-30 0/30, G-DATA-30 0/30, G-EXTRACT-30 integral 0/30 y la interpretación BLOQUEADA. Continuar adquisición P0, nunca interpretación antes de demostrar datos reales validados.

## 44. Continuidad obligatoria tras DATA-43 — prioridad adquisición narrativa P0

Resultados confirmados en CI: Área 2 compila y su suite pasó 979/979; el auditor AI-assisted QA 30 idiomas/97 variantes pasó como paquete QA no humano. Los paquetes base originales aparecen en 30/30 idiomas: 60 recursos léxicos con 1.440 entradas y 30 recursos ortográficos con 180 muestras. Pero 60 recursos léxicos y 30 ortográficos siguen pendientes de revisión; las 960 entradas no registradas siguen siendo borradores. La última ingesta productiva dio `documentCount=0` y `corpusResourceCount=0`.

No confundas paquetes lexicales/ortográficos, borradores o QA AI-assisted con corpus narrativo humano. La siguiente tarea es desarrollar el intake y revisión verificable de documentos narrativos originales para las 30 lenguas, manteniendo autoría, derechos, privacidad, variante y procedencia auténticos. Nunca falsifiques humanAuthored, aprobación o adjudicación. No interpretar antes de que los datos reales estén recibidos y validados. No tocar `1/` ni `3/` mientras se trabaja en Área 2.

Ver `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md` y `BITACORA_DE_DESARROLLO.md` para los resultados DATA-43 y la incidencia externa de compilación de Área 3.

## 45. Continuidad DATA-44 — eojeol medido en el QA de 291 documentos

La auditoría `assistant-generated-corpus-pilot` publica `eojeolCandidateCount` por idioma, variante y total sobre los 291 documentos y también sobre 97 sondas. CI en HEAD `7dfc58f08912044059f4e536f9be4a37691f8bd2`: Área 2 979/979 tests, auditoría aprobada, 138 spans eojeol en el conjunto y seis en las sondas coreanas. Las otras 94 sondas registran cero.

Son datos QA originales AI-assisted, no corpus humano/gold; el intake productivo sigue en 0 documentos. Mantener esa separación y continuar P0 con la adquisición verificable de documentos narrativos propios para las 30 lenguas. No iniciar interpretación.

## 46. Continuidad DATA-45 — intake local y autónomo en Área 2

El catálogo `data/source-corpus-intake/target-registry.json` define solo los 30 idiomas y 97 tags; no contiene corpus. `prepare:original-intake` y `audit:original-intake` deben usarlo por defecto, sin leer Área 1. Mantener `--area1-root` solo como compatibilidad. La prueba verifica los 194 slots y el informe vacío sin Área 1. La adquisición real continúa en 0 hasta recibir documentos originales con procedencia, derechos y revisión auténticos.

## 16. Continuidad vigente DATA-46 — entrada directa de texto fuente (2026-12-02)

La versión 0.12.97 añade `scripts/observe-source-text.mjs` y el comando `npm run observe:source-text`. La herramienta recibe UTF-8 local o stdin, valida idioma y variante con el catálogo propio 30/97, ejecuta `observeNarrativeSourceSurface` y emite métricas agregadas y SHA-256. Rechaza UTF-8 inválido/BOM; no altera ni persiste el manuscrito. Las superficies solo se exponen con `--include-spans`.

**Límite explícito:** los 97 tags son validados, pero la extracción continúa usando las reglas del perfil base; no declarar soporte regional completo. Las pruebas de 30 idiomas son sintéticas y solo de comportamiento técnico. No son corpus humanos/gold. DATA-46 no cambia PROFILE-30, G-DATA-30 ni G-EXTRACT-30: estos últimos siguen 0/30 y la interpretación permanece bloqueada.

**Siguiente trabajo P0:** obtener textos originales propios autorizados para cada lengua/variante y utilizar el CLI para medir brechas concretas. A partir de esas muestras, cerrar primero las fallas observables de adquisición (offsets, escrituras mixtas, grafemas, estructura, unidades, puntuación, citas y números), con pruebas por idioma y variante. Para QA, los fixtures deben quedar etiquetados como sintéticos; no crear autores, permisos, validaciones o gold ficticios. Cuando existan documentos humanos reales, ingresarlos al staging privado y completar verificación de autoría/derechos/privacidad y revisión competente. No abrir interpretación ni aumentar gates por la mera ejecución del CLI.

**Evidencia y documentación:** consultar `docs/DATA_46_DIRECT_SOURCE_TEXT_ACQUISITION_CLI_0.1.0.md`, `ESTADO_FASE_2_DATOS_30_IDIOMAS.md`, `ESTADO_Y_PROGRESO.md` y `BITACORA_DE_DESARROLLO.md`. Antes de declarar validación, revisar el resultado de GitHub Actions del HEAD que contiene código, pruebas y documentación; no atribuir el resultado de un commit anterior al HEAD actual.

## 17. Continuidad DATA-47 — importación de lotes originales JSONL

La herramienta `scripts/ingest-source-corpus-jsonl.mjs` y el comando `npm run ingest:source-corpus-jsonl` reciben manifiesto JSON + JSONL local. Usa el catálogo de Área 2 y exige que `targetVariantTags` sea la lista completa exacta del idioma, mientras que `resource.variantTags` representa las variantes realmente presentes en el lote. Calcula SHA-256 y byteLength desde los bytes de entrada, valida JSONL y llama a `ingestSourceCorpusJsonlResource`.

**No relajar el contrato:** solo corpus literario/dialogal original monolingüe, propio del proyecto. Cada documento necesita referencias de autor/titular y derechos, privacidad aprobada, idioma base y variante coherentes, script, género, fuente, partición, texto Unicode bien formado y demás campos del esquema. Rechazar traducciones, licencias de terceros, origen desconocido, duplicados y cruces de partición. No fabricar permisos, revisiones, fuentes, autores, titulares, adjudicaciones o firmas.

**Estado de revisión:** pending sigue pending y la extracción solo genera recibos. Una declaración approved sin autenticación criptográfica sigue `caller-attested-not-authenticated`; no elevar G-DATA-30 por esa declaración. El CLI actual no importa `gold-evaluation`; el gold conserva su proceso específico. El informe no incluye texto y el CLI no persiste el JSONL.

**Siguiente P0:** procesar originales internos autorizados con DATA-47. Resolver las omisiones por documento/variante que informe el recibo. Completar 30 idiomas × variantes reales, distintos géneros/fuentes y particiones; obtener revisión real, y después evaluación empírica. No traducir un corpus monolingüe común para llenar tags. G-DATA-30 y G-EXTRACT-30 siguen 0/30; no comenzar interpretación antes de superar los gates.

Documentación: `docs/DATA_47_LOCAL_ORIGINAL_JSONL_INGESTION_CLI_0.1.0.md`. Consultar CI del HEAD exacto con las pruebas DATA-47 antes de declarar el cambio validado.

### Resultado CI DATA-47

GitHub Actions del snapshot `9eceb498dec9ddc5f1725e9510cc21bd765e412e` (ejecución [46810475320](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46810475320)): Carpeta 2 typecheck/build aprobado, **992/992 tests** sin fallos y auditor 30/97 QA aprobado. La fase completa de integración no pasó porque Carpeta 3 presenta `TS1127` en `3/src/narrative-event-entity-linking.ts:38`; no tocar Carpeta 3 por ese fallo. G-DATA-30/G-EXTRACT-30 siguen 0/30 y la interpretación continúa bloqueada.

## 18. Continuidad DATA-47.1 — persistencia de originales en staging privado

El CLI JSONL ya puede hacer recepción persistente optativa con `--store-private-intake`. Flujo operativo:
1. Preparar una vez el workspace: `npm --prefix 2 run prepare:original-intake`.
2. Preparar un manifiesto y JSONL original para una sola variante/familia.
3. Ejecutar `npm --prefix 2 run ingest:source-corpus-jsonl -- --manifest MANIFEST.json --input ORIGINAL.jsonl --store-private-intake`.
4. Revisar el preflight y el slot resultante; ejecutar `npm --prefix 2 run audit:original-intake -- --project-id ID`.

El modo de persistencia exige `resource.variantTags=[resource.languageTag]`, `resource.relativePath=corpora/<tag>/<family>.jsonl`, plan de workspace 30/97 compatible y slots `documents.jsonl` vacío, `resource.json` ausente y plantilla canónica. Escribe una sola vez; nunca reemplaza un slot poblado. Sin `--store-private-intake`, el CLI solo genera recibos y no guarda el corpus. El workspace predeterminado `2/.private-source-intake` es privado/ignorado por Git.

Un slot con mínimos estructurales cumplidos pero `review.status=pending` queda `pending-human-review`, no aprobado. La auditoría no autentica autoría, derechos, personas ni firmas; las referencias del manifiesto deben corresponder a expedientes reales. No importar material asistido por IA como si fuera humano, no fabricar evidencia y no subir el contenido privado al repo.

CI de Área 2 snapshot `f98180c56361efc4a8d442093a570cc169d723bd`: 993/993 pass; ver [run 46811599466](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46811599466). La matriz cubre los 97 tags, pero solo con fixtures sintéticos. G-DATA-30/G-EXTRACT-30 permanecen 0/30; fase de interpretación BLOQUEADA.

### Última CI de Área 2 — HEAD `c89e4de91f329f5c1624a43b6fd80adfb8e6ba39`

Ejecución [46811853566](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46811853566): typecheck/build de `2/` success; suite **993/993 pass**; auditoría QA 30/97 success. La integración se bloqueó por errores de TypeScript en `3/` (document continuity y pronoun continuity); no corregir esos módulos desde esta tarea. Continuar únicamente adquisición en `2/`.

## 19. Continuidad DATA-48 — no confundir tags con soporte regional

El módulo `src/source-language-variant-acquisition.ts` clasifica los 97 tags y reporta la cobertura regional real. Los informes DATA-46/47 incluyen `variantProfile` y `variantAssessment(s)`. El objetivo de esta etapa no es solo aceptar el tag, sino medir si la muestra corresponde a señales escriturales esperadas.

**Alcance implementado hoy:** contraste limitado de simplificado/tradicional para ocho tags zh. La tabla de marcadores es una señal interna, parcial y no transformadora; nunca etiquetar una muestra como íntegramente correcta solo por esos caracteres. Para los otros 89 tags, mantener `base-language-rules-only` y `not-profiled`; para tags base usar `not-applicable`. Los alias `nb`/`nn` permanecen en fallback `no`.

**Siguiente P0:** obtener documentos originales propios autorizados para cada variante y usar recibos de DATA-47 para identificar brechas. Construir perfiles regionales adicionales solo a partir de señales verificables en muestras propias, con fixtures QA diferenciados de corpus humano y revisión competente. No inventar dialectos, revisiones o muestras humanas y no iniciar interpretación. G-DATA-30/G-EXTRACT-30 siguen 0/30.

Documentación: `docs/DATA_48_VARIANT_AWARE_ACQUISITION_PROFILES_0.1.0.md`. Confirmar CI del HEAD exacto antes de declarar aceptación.

### Resultado CI DATA-48

Área 2 quedó validada en [46812872924](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46812872924), snapshot `21790bc647197312712e937a57f3470ce7d2ac1e`: build/typecheck success, suite completa success, auditoría QA 30/97 success. El workflow conjunto falló en las pruebas/integración de Área 3; no editar esa carpeta como parte de esta continuidad. G-DATA-30/G-EXTRACT-30 se mantienen 0/30.

### Revalidación final DATA-48 — paquete 0.13.0

Ejecución GitHub Actions [46813032989](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46813032989), snapshot `c5ac80f8b9a4bead15b5d44a1ed453ec7c66927c`:
- Carpeta 2 typecheck/build: success.
- Carpeta 2 suite completa: success.
- Auditoría QA 30 idiomas / 97 variantes: success.

La ejecución global terminó failure en la suite de Carpeta 3 y en la integración 2–3. La validación aquí reportada es independiente y corresponde a Carpeta 2; no se modificó Carpeta 3. No hay nuevo corpus humano productivo y las puertas G-DATA-30 / G-EXTRACT-30 permanecen 0/30.

## 20. Continuidad DATA-49 — evidencia ortográfica de adquisición

El módulo `source-language-orthographic-evidence.ts` añade observación conservadora de grafemas candidatos para 30 idiomas. Hay 16 conjuntos candidatos y 14 perfiles de solo escritura. La señal se transporta dentro de `variantAssessment.baseLanguageOrthographicEvidence` a los informes DATA-46/47.

No usar marcadores para identificar automáticamente el idioma, aceptar/rechazar textos o adjudicar variantes. La evidencia puede ser compartida, aparecer en préstamos/nombres/citas, o no aparecer en un documento válido. No normalizar Unicode ni cambiar la superficie. Cada perfil incluye una cautela explícita y los perfiles sin conjunto fiable permanecen script-only.

Siguiente P0: comparar con documentos originales del proyecto autorizados por variante, registrar falsos positivos/ausencias y solo ampliar perfiles cuando haya evidencia adecuada. No fabricar muestras humanas, derechos ni revisión. Fixtures de QA no cuentan como corpus. G-DATA-30/G-EXTRACT-30 0/30; interpretación BLOQUEADA.

## 21. Continuidad DATA-50 — Unicode canónico sin alterar original

La evidencia ortográfica realiza una comparación NFC temporal para equiparar representaciones canónicamente equivalentes (por ejemplo, ñ precompuesta y n+tilde combinante). La vista NFC existe solo durante el conteo; los bytes/hash/offsets/texto JSONL permanecen como fueron recibidos y el sistema no persiste una copia normalizada. En el informe devuelve `matchedMarkerCodePoints` numéricos y `comparisonNormalization: NFC-temporary-comparison-only`; no devolver glifos, superficies ni spans.

No convertir esto en normalización de documentos ni en validación lingüística. NFC no resuelve confusables, no detecta idioma, no determina dialecto y no acredita autoría. Mantener fixtures sintéticos separados del corpus humano.

CI sobre HEAD `c3953663cafeb7219064854027ed33f4bff88e40`, run [46814142641](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46814142641): typecheck/build Área 2, suite Área 2 y auditoría QA 30/97 success. G-DATA-30 y G-EXTRACT-30 siguen 0/30; interpretación BLOQUEADA.

## 22. Continuidad DATA-50 — Unicode equivalente, original inmutable

El paquete actual es `0.15.0`. La comparación de grafemas candidatos usa temporalmente NFC dentro de la función de evidencia ortográfica. **No normalizar ni reescribir el texto original**: se conservan bytes, hash, JSONL, offsets y almacenamiento exactos. El recibo contiene `matchedMarkerCodePoints` numéricos y `comparisonNormalization: "NFC-temporary-comparison-only"`; no incluye glifos ni spans del manuscrito.

No confundir esta comparación con corrección ortográfica, detección automática de idioma, identificación de dialecto ni revisión de calidad. Los perfiles candidatos son señales débiles/no exclusivas; los 14 perfiles script-only siguen así hasta que haya evidencia para ampliarlos. Los perfiles regionales no desarrollados siguen usando el perfil base.

CI completo de HEAD `3ce8c5321d646dc40b227c055b0eb69057c90fc5`: [run 46814280229](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46814280229) success; typecheck/build, suites y auditoría QA 30/97 aprobadas, integración 2–3 success. El piloto y las pruebas son sintéticos: G-DATA-30 y G-EXTRACT-30 siguen 0/30.

**Siguiente P0:** obtener material original interno autorizado, real y diferenciado por idioma y variante; procesarlo por DATA-47 y comparar con las señales de DATA-48/49/50. Registrar falsos positivos, ausencia de marcadores, mezcla de escritura y límites de extracción. Especializar reglas regionales solo con evidencia original suficiente y revisión competente. No inventar autores, derechos, revisores ni gold; no abrir interpretación antes de cumplir gates.


## 23. Continuidad DATA-51 — convertir la auditoría en adquisición accionable (2026-12-02)

Paquete 0.16.0. Existe `npm --prefix 2 run report:original-coverage -- --project-id ID`. Lee el workspace privado y genera una cola de los 30 idiomas, 97 variantes y 194 slots (literary-corpus y dialogue-corpus) con estados, requisitos faltantes y acción siguiente. Formatos: `--format markdown|json|tsv`; informe a archivo con `--output RUTA` (no sobrescribe). No imprime contenido fuente, IDs internos ni hashes y no modifica el staging.

**CI comprobada en el HEAD de la entrega:** `b23e53a6f09327ed1151cd305cca671f197667a3`; [run 46816674139](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46816674139) success. Typecheck/build de `2/` correctos, 1.013/1.013 tests de `2/`, auditoría QA 30/97 success e integración 2→3 success (1.556 tests de `3/` y 16 integraciones). Al continuar, revisar si `main` avanzó más allá de ese HEAD y revalidar solo si hubo cambios posteriores.

**Al continuar:** usar el reporte `report:original-coverage`... Ejecutar el reporte solo contra el workspace real que se indique/disponible; no rellenar ni fabricar documentos para mejorar las cifras. Usar cada brecha para orientar la recepción de originales creados por el proyecto, diferenciados por variante y familia. Exigir el mínimo estructural ya definido por el intake, revisión competente verdadera y evidencia verificable; mantener separadas autoría humana, revisión y firma.

El reporte no es corpus y no acredita ningún avance empírico: no cuenta fixtures, contenido AI-assisted ni traducciones como textos humanos. No subir el workspace privado al repositorio. Mantener G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30 hasta nueva evidencia real admitida; interpretación BLOQUEADA. No tocar carpetas 1 ni 3. Próximo desarrollo: cerrar la recepción de originales reales por variante/familia y fortalecer las verificaciones que las muestras auténticas muestren necesarias; no añadir otra capa de métricas vacías en lugar de datos.

## 24. Continuidad DATA-52 — ruta DAG de adquisición superficial 30/30 (2026-12-02)

Paquete actual: **0.17.0**. El módulo `source-surface-acquisition` está conectado al registry, planificador, handler set, adaptador público y artefactos del runtime. El input versionado es `narrative.source-document-snapshot-set.v1.0.0`; exige snapshots explícitos con `projectId`, `documentId`, `revision`, `language` (uno de los 30 códigos base), `languageTag` BCP 47, `text` y `sourceFormat`. El output es `narrative.source-surface-observations.v1.0.0`.

**Operación:** `source-surface-acquisition`. El caller debe crear el DAG con `requestedModuleIds: ["source-surface-acquisition"]`, declarar el input artifact en `availableArtifacts`, y pasar el payload validado en `initialArtifacts` al ejecutor. Utiliza `createNarrativeExecutionPlan`, `executeNarrativeExecutionPlan` y `getBuiltInNarrativeHandlers` desde `dist/index.js`. La guía completa y los límites están en `docs/DATA_52_DAG_SOURCE_SURFACE_ACQUISITION_30_LANGUAGES_0.1.0.md`.

El handler procesa siete capas de adquisición por snapshot: escritura/dirección; rangos; grafemas; estructura; unidades textuales; límites de cita; números y puntuación. Devuelve spans UTF-16 literales, evaluación de variante, completo/parcial, warnings, omissions y rango no procesado. No normaliza, traduce ni modifica el texto fuente. Una cancelación antes de procesar todos los documentos no publica una cobertura incompleta.

**Perfiles base:** todos los 30 códigos cuentan con perfil DATA-40 y su propia estrategia de unidades. La prueba por idioma comprueba compatibilidad de escrituras realmente observadas (no exige que cada texto use todas las escrituras permitidas; por ejemplo, no todos los textos japoneses contienen katakana), dirección y estrategia. No es detección automática de idioma. Las reglas regionales se limitan a señales propias de ocho tags chinos simplificado/tradicional; otros tags regionales permanecen en fallback explícito base / `not-profiled`.

**CI comprobada:** HEAD de código `40ec48c16b009675a95efe5e849bf936deb0fabb`; [Área 2–3 run 46819483897](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46819483897) success. Typecheck/build 2 y 3 success; 2: **1.019/1.019** tests; auditoría QA 30/97 success; 3: **1.559/1.559**; integración real 2→3 **16/16**.

Este resultado establece **RUNTIME-30 = 30/30 solo para la ruta técnica de adquisición de superficie en los códigos base**. No marca G-DATA-30 ni G-EXTRACT-30 integral: ambos siguen 0/30; no hay corpus humano/gold acreditado y la interpretación permanece BLOQUEADA.

**Siguiente prioridad vinculante:** recibir y procesar documentos originales creados por el proyecto, diferenciados por idioma, variante y familia. Usar esta ruta DAG en los snapshots reales; comparar señales, tramos sin resolver, escritura y parcialidad; extender reglas propias solo a partir de evidencia original apropiada. No elevar el estado con fixtures sintéticos, borradores asistidos por IA o traducciones reutilizadas. No modificar carpetas 1 ni 3.

## Historial de continuidad DATA-69 y DATA-70

DATA-69 añadió 97 terceras descripciones y elevó el inventario a 1.164 escritos, doce por tag. Su CI específico confirmó build/typecheck, suite y auditoría QA de Carpeta 2.

DATA-70 añadió 97 notas de campo (30 base + 67 regionales), no terceras cartas. La primera ficha de DATA-70 que describía cartas quedó reemplazada por `docs/DATA_70_ORIGINAL_FIELD_NOTES_97_TAGS.md`. El CI específico confirmó build/typecheck, 1.030/1.030 pruebas de Carpeta 2 y auditoría QA 30/97; el workflow global falló por build independiente de Carpeta 3. No modificar esa otra carpeta.

## DATA-71 — estado vigente de continuidad (2026-12-02)

El corpus local contiene nueve shards y 1.358 escritos: 420 base + 938 regionales, catorce por tag. DATA-71 añadió 97 segundas narraciones extensas originales, una por cada tag, con tres párrafos cada una. El preparador reconoce `original-long-form-2` y `original-variant-long-form-2`, valida dos narraciones largas y catorce documentos por tag. CI DATA-71 confirmado: run [46849705222](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46849705222), HEAD probado `eef8847560d7e80a9da408b152c2b06443de9255`; Carpeta 2 build/typecheck success, suite 1.031/1.031 pass, auditoría QA 30/97 success. 1.358/1.358 documentos completos, 0 parciales, 334.550 unidades y 0 mismatches; 194 narraciones extensas, dos por tag. La suite independiente de Carpeta 3 falló 40/2.210 pruebas (2170 pass), mientras que la integración real 2→3 pasó 16/16. No modificar 3/.

Todos los nuevos escritos son asistidos por IA, no humanos/no gold, sin contenido de terceros ni traducción reutilizada. No elevar G-DATA-30/G-EXTRACT-30, no iniciar interpretación y no modificar carpetas 1 ni 3.


## PRIORIDAD DE DESARROLLO — DATA-101 y minería de residuos CJK (2026-12-03)

Se incorporaron nueve escritos nuevos y originales: tres en chino, tres en japonés y tres en tailandés. Cada escrito tiene tres párrafos y un mínimo de 300 puntos de código. La procedencia se mantiene como proyecto asistido por IA, no humano/no gold. La preparación ejecutable está en `scripts/prepare-cjk-residual-supplement.mjs` y las pruebas en `tests/cjk-residual-supplement.test.mjs`; comando `npm run prepare:cjk-residual-supplement`.

Se añadió además `scripts/mine-cjk-residual-candidates.mjs` y su suite `tests/cjk-residual-candidate-miner.test.mjs`. El minero busca n-gramas de 2–5 grafemas dentro de `unresolved-script-run`, aplica partición determinista por documento, exige recurrencia en train y presencia independiente en holdout y publica candidatos con frecuencias. **No agrega términos automáticamente a `source-text-units.ts`**: cada sugerencia debe revisarse antes de convertirse en cambio del extractor. El comando es `npm run mine:cjk-residual-candidates`.

CI de Área 2→3 ahora ejecuta primero la preparación real DATA-101 y luego la minería sobre DATA-30 y los suplementos DATA-92–DATA-101, antes de la suite completa. Cualquier parcial, duplicado, desajuste o fallo del minero debe corregirse, no ocultarse ni neutralizarse. Los informes quedan agregados y sin documentos completos ni IDs.


## DATA-102 — diez escritos regionales CJK incorporados (2026-12-03)

Se añadieron diez escritos originales, de tres párrafos cada uno, para ocho tags chinos (`zh-Hans`, `zh-Hant`, `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-CN`, `zh-TW`, `zh-HK`), japonés `ja-JP` y tailandés `th-TH`. Cada pieza se compuso para su tag; no se duplicó el escrito base ni se tradujo una semilla común.

- Datos: `data/original-written-cjk-regional-supplement-30/written-cjk-regional-supplement-data102.jsonl`; registro `registry.json`.
- Preparador: `scripts/prepare-cjk-regional-supplement.mjs`; pruebas `tests/cjk-regional-supplement.test.mjs`.
- Comando: `npm run prepare:cjk-regional-supplement`.
- El control compara con DATA-30 y DATA-92 a DATA-101, valida los diez tags del catálogo, script/dirección, procedencia, estructura y adquisición `acquireSourceText`.
- El workflow Área 2→3 ejecuta la preparación de DATA-101, la de DATA-102 y después la minería CJK sobre ambos lotes y el corpus previo. Registrar el resultado de CI antes de marcar DATA-102 como adquisición completa.

Los textos son originales asistidos por IA, no humanos certificados ni gold; los tags regionales no certifican por sí solos naturalidad nativa. No elevar gates ni iniciar interpretación.


## DATA-101 / DATA-102 — resultados confirmados y frente de revisión (2026-12-03)

CI [Área 2→3 #47042589219](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47042589219): success. DATA-101 9/9 completos, DATA-102 10/10 completos, cero parciales y cero discrepancias de script/dirección. En ambos lotes la deduplicación con corpus anterior pasó. Área 2 1.100/1.100, auditoría QA success, Área 3 2.303/2.303 e integración 16/16.

La minería procesó 386 documentos: zh 264 (219 train / 45 holdout), ja 61 (53 / 8), th 61 (42 / 19). Candidatos que superan umbrales: zh 3, ja 9, th 78. El grupo tailandés aún contiene fragmentos ortográficos; todos los candidatos se mantienen en revisión, **sin inserción automática**. Informe: `reports/data101-data102-cjk-acquisition-ci.json`.

Siguiente trabajo obligatorio: revisar candidatos con evidencia contextual, mejorar la segmentación tailandesa y seguir adquiriendo escritos originales en los 30 idiomas/97 tags. No convertir frecuencias en aceptación léxica automática, no elevar gates y no iniciar interpretación.

## DATA-159 / DATA-185 — uso autorizado de materiales lingüísticos externos en desarrollo

La autorización DATA-159 del propietario permite adquirir y utilizar materiales lingüísticos externos reales durante el desarrollo de DATA-30, no solo para pruebas. Se deben respetar las licencias y los derechos de cada capa: obra, edición, prólogo/notas, traducción, transcripción/OCR, compilación y anotaciones. La política central vigente es `OWNER-LINGUISTIC-MATERIALS-DEVELOPMENT-2026-12-04`; no aplicar la antigua consulta-only como prohibición global.

Usar el adaptador específico DATA-185 y su catálogo cerrado para las cinco fuentes iniciales PD/CC0. Los contenidos se guardan de forma privada en `2/.private-development-corpus/`, ignorado por Git. No copiar corpus ni fragmentos al repositorio. Conservar proveedor, URL, commit, autor, idioma/tag original, jurisdicción, derechos por capa, licencia, atribución, transformaciones, bytes y SHA-256. Auditar el texto íntegro con el observador DATA-30 y mostrar solo agregados.

No reactivar Tatoeba, Common Voice, Common Corpus, Wikisource u otros importadores históricos genéricos por inferencia: permanecen bloqueados hasta tener adaptador, revisión de fuente/licencia/idioma y pruebas propios. DATA-163 sigue test-only; no cambiar etiquetas para convertirlo en desarrollo. El alcance DATA-185 actual no permite training, runtime, producto, gold ni redistribución.

No contar una obra base como variante regional; no confundir `complete` técnico con naturalidad nativa. No elevar G-DATA-30/G-EXTRACT-30 ni desbloquear COMPRENSIÓN-30 por el volumen de corpus externo. Seguir ampliando las fuentes idioma por idioma, con especial prioridad inicial para id/ro/da y revisión por separado de variantes regionales. Documentar código, pruebas, CI, limitaciones y próximos pasos en bitácora e índice.

## DATA-186 — cómo revisar `mixed` sin alterar automáticamente la fuente

DATA-186 incorpora métricas de escritura/dirección y conteos redacted para `mixed`. Antes de cambiar un carácter, comparar con la imagen de la edición y la capa editorial/transcripción: Tomóchic usa OCR de la quinta edición de 1911; I Canti usa la edición Hoepli de 1920. Las escrituras griegas en poesía pueden ser citas legítimas. El árabe/hebreo en un texto español y los dos caracteres cirílicos en italiano son candidatos de revisión, no errores demostrados. No eliminar ni normalizar por heurística. Documentar evidencia por decisión; conservar original, hash y diff en un workspace privado y separado. No mezclar correcciones con originales author-owned ni con DATA-163 test-only.

## DATA-186 — cola de revisión y regla de no autocorrección

La cola de revisión manual está en `data/development-corpus/source-fit-review-queue.json`. Procesar candidatos por fuente y comparar cada uno con la edición escaneada indicada. No eliminar glifos, transliterar ni modernizar en lote. Las líneas son coordenadas del Markdown upstream, no páginas del libro. Antes de corregir: comprobar la imagen de página, registrar evidencia, anotar decisión y generar diff/hash en workspace privado. Mantener originales sin modificar y no elevar aceptación ni gates por esta revisión.

## DATA-190 — regenerar la cola sin redescargar fuentes

Cuando exista un workspace local DATA-185 válido, usar npm --prefix 2 run audit:authorized-development-corpus:review -- --workspace ./.private-development-corpus. El comando reaudita el índice, manifiestos, documentos UTF-8 y SHA-256; después exporta la cola privada de cotejo a .source-fit-review-queue.json. No versionar ni copiar esta salida fuera del workspace privado. No volver a descargar si la auditoría local basta.

La exportación es únicamente una herramienta de preparación: no convierte candidatos en errores confirmados, no modifica fuentes, no elimina glifos, no aprueba revisión humana y no promueve cobertura ni gates. Cotejar los números de línea del Markdown bruto con la imagen/facsímil de la edición exacta; registrar página/folio, evidencia y decisión individual por caso. Ver [DATA-190](docs/DATA_190_PRIVATE_SOURCE_FIT_REVIEW_EXPORT.md).

## DATA-191 — uso del inventario de candidatos sin confundirlo con adquisición

El inventario `data/development-corpus/upstream-source-candidate-inventory.json` contiene metadatos, no textos de obras ni fuentes aprobadas. Se regenera con `npm --prefix 2 run discover:development-source-candidates`. No se debe usar este inventario como allowlist DATA-185, ni descargar automáticamente todos los candidatos, ni contar locales como variantes regionales validadas.

Cada fila conserva `developmentUseApproved=false` y `acquisitionAllowed=false`. La revisión es individual: autoría y coautores; derechos de obra; edición/impresión; editor/traductor; transcripción, OCR y aparato; licencia específica; jurisdicción y plazo; evidencia. La declaración upstream de PD en EE. UU. no resuelve los derechos en Brasil ni los de colaboradores posteriores. Solo tras una revisión completa se puede proponer una entrada individual al allowlist DATA-185 y ejecutar adquisición controlada.

El inventario informa 27/30 bases con candidatos y ninguna entrada para `id`, `ro`, `da`; esto no modifica el estado real del corpus, que sigue 5/30 idiomas y 5/97 tags aprobados/adquiridos. Ver [DATA-191](docs/DATA_191_UPSTREAM_SOURCE_CANDIDATE_INVENTORY.md).

Para validar que el inventario versionado coincide con el manifiesto upstream fijado sin modificarlo, ejecutar `npm --prefix 2 run verify:development-source-candidate-inventory`. El workflow DATA-185 realiza esta comprobación automáticamente después del build. El comando consulta exclusivamente el manifiesto; no descarga textos de las obras. Para regenerar después de una revisión explícita, usar `npm --prefix 2 run discover:development-source-candidates` y revisar el diff antes de incorporarlo.

## DATA-192 — fuentes candidatas de id / ro / da

Usar `data/development-corpus/uncovered-language-source-evidence-ledger.json` como evidencia de descubrimiento, nunca como catálogo de fuentes autorizadas. Ninguna de sus cuatro pistas está aprobada. Para ro, comparar ROM045 con el facsímil Zenodo enlazado; preservar atribución CC BY 4.0 y revisar la edición impresa de 1942 frente a la primera edición de 1863. Para da, obtener el inventario ADL y revisar los derechos por título, autor, edición y jurisdicción; no convertir PDM en permiso universal. Para id, no tratar la licencia CC BY 4.0 del dataset de metadatos como licencia de sus textos completos. Resolver antes las diferencias 1920/1921 y 1940/1941 de `Azab dan Sengsara`, y cotejar la edición concreta antes de seleccionar la transcripción CC BY-SA.

El ledger indica que el XML ROM045 se recuperó una vez para inspección de procedencia, pero no se guardó ni se añadió al corpus; no borrar esta trazabilidad. Mantener todos los campos de aprobación en false. No insertar estos datos externos en author-owned intake ni marcarlos gold. No incrementar cobertura. Ver [DATA-192](docs/DATA_192_UNCOVERED_LANGUAGE_SOURCE_EVIDENCE.md).

Para el candidato danés `Stille Eksistenser` de 1886, fuente primaria: `https://www.kb.dk/e-mat/dod/130011110275-bw.pdf`. El registro PDF de la Biblioteca Real declara la edición libre de derechos con atribución. La portada enumera cuatro relatos, incluido `Ved Vejen`. La ficha bibliográfica sitúa la primera edición de `Ved Vejen` en páginas [167]–403. No afirmes verificación visual ni adquisición: el PDF no se descargó y el visor de capturas falló. Próximo paso: recuperar el PDF en workspace privado, renderizar y revisar portada/índice/inicios y finales de cada obra, confirmar páginas, excluir materiales editoriales ajenos, calcular SHA-256, convertir/preparar UTF-8 y ejecutar QA antes de proponer el registro en DATA-185. Permisos de intake continúan false hasta completar estas acciones.

Se intentó recuperar el PDF oficial `Stille Eksistenser` mediante el descargador y HTTP; el contenedor no pudo resolver `www.kb.dk` por DNS. No afirmar descarga ni extracción, y no repetir múltiples intentos idénticos desde el mismo entorno. Mantener el bloqueo documentado, continuar con desarrollo del adaptador PDF usando fixtures o volver a intentar desde un entorno con conectividad DNS funcional. No usar el PDF extraído por el visor web como sustituto de los bytes originales.

