## 2026-12-07 — DATA-187: fuentes rumana y noruega

- Se añadieron dos obras a la allowlist RUNTIME-30: *Povești* (#62916, Ioan Slavici, 1908, rumano) y *Den engelske Lods* (#12844, Henrik Wergeland, primera publicación 1844, noruego). Se registraron autor, idioma, edición, URLs y derechos por obra.
- Se actualizó el mapa de política y las pruebas de identidad/recuento de Gutenberg (8→10); el registro total de esta rama queda en 144 entradas.
- **Adquisición real completada:** CI #47950165848 SUCCESS verificó las tres obras pt/ro/no en memoria; hashes y puntos de código quedaron registrados en DATA-187. Ningún texto fue persistido. La ejecución histórica #47754018866 sigue siendo de 141 entradas; las tres nuevas obras aún no han sido entrenadas.
- Documento: [DATA-187](docs/DATA_187_ROMANIAN_NORWEGIAN_GUTENBERG_INTAKE.md).

## 2026-12-07 — DATA-185: nueva obra portuguesa Project Gutenberg

- Se verificó la ficha oficial de Project Gutenberg #74475: título *A escrava Isaura : romance*, autor Bernardo Guimarães (1825–1884), idioma portugués, publicación original de 1875 y estatus declarado de dominio público en EE. UU.; se confirmó el endpoint de texto UTF-8.
- Se agregó el registro source-specific y la identidad exacta al mapa de política Gutenberg de RUNTIME-30. La suite de adquisición ahora espera ocho entradas Gutenberg y valida el nombre del autor.
- La allowlist pasa de 141 a 142 entradas. El job [#47948157443](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47948157443) adquirió y verificó en memoria la nueva obra: 348.122 bytes, 321.938 puntos de código, SHA-256 bruto `b6d2b54ed8fed44044d6c0a4c4f4306f38b7b0cb579e927aedfc3a12b1c444fc`; derechos y marcadores correctos; sin persistir texto. La ejecución #47754018866 sigue siendo evidencia histórica de 141 fuentes; la nueva obra aún no ha sido entrenada.
- La CI inicial señaló dos expectativas obsoletas: el test de especialista buscaba `authorized-statistical-profile` aunque el código emite `runtime-observation`, y una suite de autorización esperaba 7 obras Gutenberg. Se actualizaron las pruebas al contrato actual y al recuento de 8; se abrió una nueva ejecución CI.
- Documento y procedencia: [DATA-185](docs/DATA_185_PORTUGUESE_GUTENBERG_74475_INTAKE.md).

---

## 2026-12-05 — evaluación holdout interna del entrenamiento estadístico autorizado

- Cada texto de la allowlist se divide por puntos de código en un 75% inicial para entrenamiento y 25% final reservado. Los fragmentos de entrenamiento son de hasta 1.000 puntos de código para mantener límites de memoria.
- El holdout se mantiene separado del acumulador. Tras finalizar el perfil, el scorer compara cada fragmento reservado con los 30 perfiles y registra top-1, top-3 y rango por idioma, sin imprimir ni conservar texto.
- La medida es **interna a la misma obra** y está explícitamente marcada como no gold/no independiente; sirve para diagnosticar perfiles antes de ensayar otros dominios.
- El perfil entrenado se carga a continuación en `processLanguageDocument` para los 30 idiomas. No se asigna idioma ni se certifica comprensión.
- Pruebas actualizadas: verifican 30/30 holdouts, el split exacto de 3.000/1.000 puntos en los fixtures y ausencia de texto en informe/perfil.
- CI final de entrenamiento: todavía en ejecución en el corte; adquisición real de obras no se cuenta hasta el paso de entrenamiento y su reporte terminal.

---

## 2026-12-05 — reactivación autorizada del entrenamiento RUNTIME-30 con literatura CC0/dominio público

- **Corrección del propietario:** la autorización anterior limitada a pruebas ha sido sustituida por OWNER-CC0-PD-TRAINING-2026-12-05. Se permite entrenamiento estadístico únicamente con la lista exacta de 30 fuentes de data/external-corpus/authorized-literature-sources-v1.json: 27 obras CC0 1.0 con derechos de obra verificados, dos obras Project Gutenberg de dominio público en EE. UU. y el escaneo indonesio documentado como dominio público en Indonesia.
- **Pipeline nuevo:** scripts/train-approved-literature-runtime30.mjs; comando npm run train:approved-literature-runtime30. Adquiere por el ejecutor de allowlist, valida derechos/procedencia, toma una muestra inicial acotada de 4.000 puntos de código por idioma, crea fragmentos de 1.000 puntos y entrena frecuencias de n-gramas Unicode 1–3 con claves SHA-256.
- **Integración:** el perfil hashed-unicode-character-ngram-frequency-profile se valida y se carga en processLanguageDocument para los 30 tags. El runner falla si falta cualquier idioma, si cambia el orden de la allowlist, si no se verifica la fuente/licencia, si el perfil supera el máximo del runtime o si alguna carga de perfil no genera evidencia completa.
- **Límites:** es entrenamiento estadístico ortográfico, no un LLM; no aprende por sí solo morfología, sintaxis, semántica, pragmática ni matices culturales. Un libro por idioma no representa dialectos, épocas ni géneros. La muestra indonesia deriva de OCR no revisado. La aceptación humana/gold permanece separada.
- **Privacidad crítica:** comprobado que jmpixelapp-jpg/desarrollo es un repositorio público. Por ello el workflow no sube artefactos ni perfiles; el modelo y el informe solo existen en el runner temporal, se prueban y se eliminan. Los logs conservan únicamente hashes y métricas, sin textos ni n-gramas literales. No se crea una copia persistente para el propietario.
- **Rutas que siguen bloqueadas:** Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA y cualquier fuente no incluida exactamente en la allowlist. No se reutilizan lotes históricos Tatoeba/CC BY.
- **Archivos principales:** PROJECT_PERMISSIONS.md, AGENTS.md, data/external-corpus/authorized-literature-sources-v1.json, scripts/external-corpus-policy.mjs, scripts/acquire-train-approved-literature-runtime30.mjs, scripts/train-approved-literature-runtime30.mjs, tests/train-approved-literature-runtime30.test.mjs, package.json y .github/workflows/area-1-runtime30-licensed-literature-training.yml.
- **Verificación:** el pipeline, las pruebas y el workflow se publicaron en main. La ejecución real de adquisición/entrenamiento con los 30 textos queda pendiente de resultado de CI; no se declara todavía 30/30 entrenado ni un perfil creado hasta tener el reporte del runner. Tampoco se declara aceptación lingüística gold.

---

## 2026-12-05 — RUNTIME-30: reconciliación transversal y preservación de ambigüedad

- Se corrigió `language-interpretation-reconciliation.ts`: los candidatos sintácticos con el mismo tramo pero lemas/UPOS distintos ya no se colapsan en la primera lectura. Se registra `ambiguousTokenAnalysisCount`, hallazgo por span y estado sintáctico parcial.
- El reconciliador rechaza spans morfológicos duplicados, tokens malformados y selecciones contextuales/pragmáticas que no existan entre sus candidatos.
- Se añadió una frontera segura: estructuras malformadas de morfología, sintaxis, relaciones, contexto, roles semánticos o pragmática se devuelven como `rejected` tipado, sin excepción no controlada.
- Esquema del ledger: 1.1.0; motor: 0.3.0. La verificación dedicada incluye la prueba de reconciliación en `verify:runtime-30`.
- CI dirigido #47499543420: **296/296 pruebas PASS, 0 fallidas; 9/9 controles PASS; type-check/build PASS**.
- Commits funcionales y de pruebas: `60d8948`, `3db178f`, `a3ad45f`, `a04a1a0`, `1b9be38`, `e947a14`; pruebas/fixtures: `5c41917`, `5bf275b`, `3303434`, `acfdd8f`, `d02be73`, `b1635cc`. Reporte: [RUNTIME30_CROSS_LAYER_INTERPRETATION_2026-12-05.md](docs/RUNTIME30_CROSS_LAYER_INTERPRETATION_2026-12-05.md).
- Suite integral Área 1 #47499544639 seguía en ejecución al corte. No se declara PASS hasta su cierre. La CI de literatura real sigue separada y tampoco equivale a gold lingüístico.
- No se usaron ni descargaron textos externos; sin entrenamiento, perfiles, n-gramas ni datasets derivados. No se modificaron Carpetas 2/3.
- Aceptación lingüística acreditada: **0/30 idiomas y 0/97 variantes**, sin cambio.
- Siguiente: cerrar la suite integral, ampliar el parsing sintáctico composicional más allá de plantillas exactas y preparar recursos originales revisados por idioma/variante para que las cinco capas se ejecuten sobre texto real.

---

## 2026-12-05 — RUNTIME-30: reporte por capa de la validación con literatura real

- Se corrigió la observabilidad de la prueba temporal con las 30 fuentes autorizadas: cada fragmento informa los estados de morfología/sintaxis, contexto, relaciones gramaticales/semánticas, reconciliación de ambigüedad y pragmática.
- Si no se suministra un paquete lingüístico revisado, la capa aparece como `not-executed-no-reviewed-resource`; ya no se confunde procesamiento de texto con análisis lingüístico.
- El runner actual sigue verificando lectura UTF-8, locale, estructura/segmentación disponible y reconstrucción exacta. **No ejecuta análisis lingüístico profundo sobre esas obras**, porque no se pasan paquetes aprobados a `processLanguageDocument`.
- Se añaden contadores de notas culturales sin guardar sus textos y estados explícitos para validación humana aún no realizada.
- Commits de código/pruebas: `7bb07298683681742256fb82e77dc121f9a6b0bb` y `7b45ee339c56c7f67958acfa2f5a75796375dda1`; reporte: [RUNTIME30_REAL_TEXT_LAYER_COVERAGE_2026-12-05.md](docs/RUNTIME30_REAL_TEXT_LAYER_COVERAGE_2026-12-05.md).
- CI confirmado: #47498706279 terminó `success` con **2.266/2.266 pruebas, 0 fallidas y 9/9 controles de política PASS**; incluye las dos regresiones nuevas de cobertura por capa. Literatura real #47498706263 sigue pendiente y todavía no tiene jobs; por eso no hay resultado de adquisición/ejecución sobre las obras. Área 1 #47498706265 e integración #47498706320 quedaron canceladas tras pushes concurrentes posteriores; no se interpretan como fallos.
- Permiso vigente: solo texto de la allowlist CC0/dominio público para pruebas funcionales temporales; sin entrenamiento, perfiles, n-gramas, datasets derivados ni incorporación al producto. No se modificaron carpetas 2/3.
- Aceptación gold sigue en **0/30 idiomas y 0/97 variantes**.
- Siguiente: cerrar CI, preparar recursos propios revisados por variante para que las capas sí se ejecuten sobre texto real y crear casos gold con doble revisión independiente y adjudicación.

---

## 2026-12-05 — RUNTIME-30: corrección bibliográfica y CI de validación temporal

- Commit en `main`: `e68338ab33909334c1b3ec9fb64d292614930c06`.
- `authorIdentityMatches` coteja primero tokens de nombre/apellido completos y luego iniciales, sin reutilizar la misma palabra observada; evita falsos rechazos de nombres en orden bibliográfico y el falso positivo de una palabra que satisface dos iniciales.
- Se corrigió la prueba de consistencia del permiso para exigir la prohibición de entrenar, ajustar, evaluar o crear modelos/perfiles/n-gramas con los textos externos.
- CI [#47493850517](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47493850517): 2.247/2.247 tests de RUNTIME-30 y 9/9 verificaciones de permiso/procedencia PASS.
- CI [#47493850537](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47493850537): matriz Node.js 26 y pruebas Unicode/multilingües PASS en Ubuntu, macOS y Windows; QA de paquetes propios seguía en curso al corte.
- CI [#47493850509](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47493850509): integración transversal 1–3 en curso al corte.
- CI [#47493850519](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47493850519): compilación y guardas test-only PASS; descarga temporal/ejecución real sobre 30 idiomas aún in_progress. Sin reporte final, no se declara adquisición ni validación 30/30.
- Se verificó que los pasos antiguos Tatoeba/UD/Common Voice/entrenamiento del workflow general tienen `if: false`; no se ejecutaron.
- Alcance vigente: solo pruebas funcionales y validación de runtime con las 30 fuentes CC0/dominio público allowlisted. Sin entrenamiento, modelos, perfiles estadísticos/n-gramas, datasets derivados, integración al producto ni persistencia de texto/OCR.
- Aceptación lingüística gold continúa 0/30 idiomas y 0/97 variantes; esta CI comprueba software/ingestión/reconstrucción, no calidad lingüística humana.
- Próximo: cerrar reporte de validación real, finalizar QA e integración; después usar métricas por fenómeno/idioma para corregir morfología, sintaxis, contexto, relaciones y pragmática sin inflar aceptación.

---

## 2026-12-05 — RUNTIME-30: corrección contextual y validación técnica del corte

- Se corrigió cueEvidence en language-semantic-context.ts y language-pragmatics.ts: las búsquedas conservan una pista ya hallada al finalizar el recorrido, en vez de descartarla por ausencia de una segunda coincidencia.
- Se corrigió authorIdentityMatches del intake Project Gutenberg para aceptar el orden bibliográfico apellido/nombre y nombres con iniciales, con pruebas de coincidencia, falsos positivos y campos vacíos. Se mantuvieron las comprobaciones de título, idioma, ficha de derechos y jurisdicción.
- Se alinearon README, documentación de cinco capas, política de corpus, índice y pruebas de consistencia con OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05. Se mantuvo el hard-stop para fuentes y adaptadores no incluidos en la lista cerrada.
- Commit funcional/documental: a334aac887f102f0e7753f2f29b719e54a8a971d.
- CI Área 1 #47492327125: 2.246/2.246 PASS, type-check/build y benchmark success. Política/regresión sintética #47492327107: 151/151 y 9/9 PASS. QA multiplataforma #47492327218: Node 26 Ubuntu/Windows/macOS success.
- Los pasos antiguos de adquisición Tatoeba, UD y Common Voice aparecen skipped. La adquisición autorizada de las 30 fuentes CC0/PD aún no tiene un resultado final verificado y no se marca como completada.
- Integración transversal #47492327217: builds de áreas 1–3 y prevalidaciones success; suites de áreas 2/3 y la prueba final de integración seguían en progreso en el momento del registro.
- Aceptación gold sin cambio: 0/30 idiomas y 0/97 variantes; todavía no hay revisión humana competente e independiente acreditada.
- Siguiente: cerrar la integración transversal; ejecutar solo la ruta dedicada CC0/PD y verificar 30/30 adquisiciones/perfiles; preparar y obtener evaluación humana por fenómeno y variante; ampliar parsing generalizador por encima de plantillas exactas.

---

## 2026-12-05 — RUNTIME-30: validación de rangos con índice de líneas

- `canonical-document-model.ts` calculaba la línea de cada extremo recorriendo desde el inicio del texto. En documentos con muchos bloques, separadores o ítems de lista, ese trabajo repetía los mismos prefijos y podía crecer como O(longitud del texto × cantidad de rangos).
- Se sustituyó por una pasada O(n) que crea offsets de inicio de línea y búsquedas binarias O(log líneas) por extremo. Se conserva la semántica de CRLF como una sola frontera, además de CR y LF individuales.
- Se agregó una regresión sintética con texto mixto `CRLF / CR / LF`, comprobando un rango multilínea válido y el rechazo de un `lineEnd` incorrecto.
- Commits: `448504f` (índice), `9f4f91d` (aplicación también a separadores), `e703a6a` (regresión).
- Validación local no ejecutada desde esta integración; GitHub Actions inició los workflows para el commit `e703a6a`. No declarar PASS hasta que concluyan.

## 2026-12-04 — RUNTIME-30: cierre de ejecución automática de corpus y restablecimiento de política reference-only

- Se detectó que `.github/workflows/area-1-authorized-corpus-training.yml` se disparaba en cada cambio de pruebas y ejecutaba adquisición/entrenamiento externo. Se sustituyó por CI de regresiones y verificación explícita de que el workflow no contenga pasos de adquisición.
- Se alinearon `PROJECT_PERMISSIONS.md`, `AGENTS.md`, `1/data/external-corpus/sources.json` y `1/scripts/external-corpus-policy.mjs` con la política reference-only: consulta técnica lícita para desarrollo original, sin descarga, importación, persistencia, procesamiento como corpus, fixtures externos, evaluación ni entrenamiento.
- El guard ahora rechaza también las rutas Tatoeba antes permitidas; las colecciones externas existentes quedan en cuarentena.
- Se actualizaron las regresiones de política para exigir bloqueo de corpus y workflow sin adquisición.
- Commits: workflow `01b6813aaea3b50a356625068ba5a6e421386135`; permisos `b2d3997cdbdd296cb5d83bffe202c1e6952a0d55`; AGENTS `5dbc759019bb03f8e76e3c31c8ed60f08363f2e1`; registro `184095d963f26c02115cf7c9d32122830ecb2448`; guard `b001cb0986ad825317f8b582762309340160b2a9`; pruebas `9d5dc539b99071631b18fc9d6d19a83d286f5f7d`, `6735f33cdb4afa75ca3db85926df1858420f0b05`.
- **Incidente de CI en curso:** una ejecución iniciada antes del cambio (`47460119701`) ya había pasado a su paso de adquisición Tatoeba. La integración disponible no expone una acción de cancelación; no se afirma que haya sido detenida. Los siguientes pushes ya usan el workflow sin adquisición.
- Próximos pasos: verificar las nuevas suites de política, confirmar CI del runtime y mantener las rutas de corpus bloqueadas.

## 2026-12-04 — RUNTIME-30: reparación de fixture de integración morfosintáctica

- La CI detectó tres fallos en pruebas públicas de integración: el helper entregaba al runtime los objetos de resultado del cargador en vez de sus arrays `entries`. El runtime rechazaba correctamente el tipo incorrecto; el defecto estaba en el fixture de prueba.
- Se corrigió `tests/language-morphosyntax-runtime-integration.test.mjs` para pasar `entries.morphology.entries` y `entries.syntax.entries`.
- Commit: `cb7b9aa067c9ae84b1a92cd02a44f85f4597a252`. La nueva ejecución de CI debe confirmar el arreglo.
  
## 2026-12-04 — RUNTIME-30: separar clases de evidencia léxica y subcadena

- `src/language-evidence-candidates.ts` registra por separado marcadores de token completo y marcadores internos por subcadena. La clasificación `evidenceKinds` consulta ahora el tipo de evidencia realmente observado, en vez de inferirlo comparando cardinalidades de conjuntos de marcadores.
- Se conserva el comportamiento de abstención: el resultado sigue siendo `und/undetermined`; los marcadores no asignan idioma ni confianza.
- Cambio funcional: commit `d353afc74a6da0937deec597e1bc707d4b753cb0`.
- CI pendiente; no se declara validación hasta obtener ejecución confirmada.
- Próximo paso: revisar las métricas y cobertura de evidencia por idioma y variantes sin convertir candidatos preliminares en detección calibrada.

## 2026-12-04 — RUNTIME-30: sintaxis por dependencias, constituyentes y cláusulas

- Se amplió `src/language-syntax.ts` para aceptar tres tipos explícitos de anotación: árboles de dependencias; spans de constituyentes con roles; y relaciones entre cláusulas con conectores. La API pública `processLanguageDocument(input)` devuelve estos resultados por oración en `syntaxProfiles`.
- El loader sintáctico conserva el gate: solo admite paquetes propios de familia `syntax`, variante BCP-47 exacta, manifiesto aprobado y bytes comprobados por longitud/SHA-256. No admite directamente los borradores.
- Los spans se normalizan por offset UTF-16 ascendente antes de validar intervalos. Se detectó que siete de las 60 anotaciones sintácticas base estaban en orden no posicional (por ejemplo, el modificador francés `doucement` aparecía después del objeto en el array aunque antes en la oración). Se ordenan sin cambiar texto, rol ni offset; solapamientos reales siguen rechazándose.
- Se añadió `scripts/prepare-runtime-syntax-candidates.mjs`: transforma 60 candidatos sintácticos base y 67 regionales (30 idiomas base / 67 tags) a un JSONL de candidatos de runtime, conservando SHA-256 de archivo/fila, línea de origen, fuente, idioma y estado de revisión.
- El importador no crea manifiesto ni activa recursos. Todos los candidatos conservan `packageIntegration: false`, `goldPromotion: false`, revisión de hablantes pendiente, revisión de derechos pendiente y `goldCount: 0`. El archivo generado solo se materializa con `npm run prepare:runtime-syntax-candidates --prefix 1` y permanece bajo `data/own-language-packs/drafts/`.
- Pruebas añadidas: plantilla de dependencias para los 30 tags base; spans sujeto/núcleo/objeto; cláusulas principal/subordinada; conectores; spans UTF-16 fuera de fuente; normalización del caso francés desordenado; 60/67 candidatos; trazabilidad/hash; no promoción automática.
- CI confirmado tras corregir la normalización de spans y las fixtures: workflow completo de Área 1 [#47458358747](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47458358747), commit `6d68bb01698094f779a0e012603a944f72fe6a40`: **success**. Type-check/build, auditoría Unicode, datos de normalización, suite completa Área 1 **2.122/2.122 PASS**, benchmark, auditoría de los 30 paquetes propios y verificación de muestras originales: PASS. Matriz Node.js 26 en **Ubuntu, Windows y macOS: success**. Los pasos opcionales de descarga/adquisición de corpus externos quedaron omitidos en esa ejecución y no se cuentan como adquisición. El fallo previo de importación (`own-ms-fr-003` con spans fuera de orden) quedó resuelto ordenando por offsets; después se corrigió la expectativa de roles franceses y el offset UTF-16 del fixture anidado. La rama `main` actual contiene esos mismos archivos RUNTIME-30 sin modificaciones posteriores (verificado en HEAD `2fa989d1caf743ba1685918bdeaa8b298b066224`); la integración transversal posterior fue cancelada por commits concurrentes de otras áreas, no por fallo de contrato.
- Próximo trabajo: cerrar CI completa; ejecutar y auditar el lote candidato de 127 anotaciones; generar intake para revisión nativa, especializada regional y de derechos; incorporar solo entradas aceptadas a paquetes sintácticos verificados; avanzar después de lookup exacto a parsing productivo y desambiguación contextual.

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Ninguna espera el cierre/gate de otra para desarrollar tareas independientes. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, nunca el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Las instrucciones históricas incompatibles quedan sustituidas. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

## 2026-12-04 — armonización documental: desarrollo simultáneo de las tres áreas

- Decisión operativa: RUNTIME-30, DATA-30 y COMPRENSIÓN-30 se desarrollan simultáneamente. Los gates separados miden aceptación y disponibilidad de entradas; no bloquean el inicio ni la continuidad del trabajo independiente de otra carpeta.
- Se retiraron o marcaron como históricos los mandatos secuenciales que exigían cerrar RUNTIME-30 antes de DATA-30 o cerrar RUNTIME-30/DATA-30 antes de comenzar COMPRENSIÓN-30.
- Se alinearon arquitectura maestra, README raíz, AGENTS, prioridades de las tres carpetas, instrucciones IA, planes, estados, índices y documentos históricos de bloqueo.
- Política vinculante: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md). Arquitectura: [ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).
- Dependencias: identificar contrato/DTO/snapshot concreto que falte, documentar su efecto acotado, desarrollar con contratos/fixtures propios claramente etiquetados, probar errores/límites y conectar cuando llegue la entrada real.
- No se rebajaron criterios de aceptación ni se convirtió fixture sintético en corpus humano/gold. La integración y aceptación con entradas reales siguen dependiendo de sus evidencias respectivas.
- Próximos pasos: (1) continuar implementación/pruebas en las tres carpetas en el mismo ciclo; (2) registrar dependencias exactas y responsables; (3) integrar progresivamente productores y consumidores; (4) auditar nuevos documentos operativos antes de añadir reglas que puedan contradecir la política transversal.


## 2026-12-04 — RUNTIME-30: primer lookup morfológico integrado

- Commit funcional: `c17feaa19aaab20a4d7982cebd651b1cf2c48450`.
- Se añadió `src/language-morphology.ts` y se integró en `processLanguageDocument(input)` como lookup opcional por variante exacta, con salida de lema, UPOS, FEATS, ambigüedad y spans UTF-16.
- Se añadió la suite `tests/language-morphology.test.mjs` y se actualizó el contrato del runtime a **0.6.19 / schema 1.1.0**.
- CI Área 1 [#47453166543](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47453166543): type-check/build PASS, **2.100/2.100 pruebas PASS**; matrices Node.js 26 en Linux/Windows/macOS success.
- Las pruebas recorren los 30 tags base con fixtures sintéticos. Esto demuestra el camino de ejecución y el contrato, no precisión/naturalidad de los 30 idiomas ni cobertura gold.
- Límites: lookup exacto de superficie; no genera flexiones productivas, no ejecuta análisis de dependencias, no desambigua sentidos mediante contexto ni sustituye revisión humana.
- Siguiente: fortalecer la carga de paquetes y procedencia; obtener recursos morfológicos aprobados por variante; implementar sintaxis/contexto con evidencia y abstención.

## 2026-12-04 — RUNTIME-30: formalización de los cinco frentes lingüísticos

- Se creó [RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md](docs/RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md) como especificación consolidada para los cinco frentes solicitados: (1) morfología y sintaxis; (2) significado contextual; (3) relaciones gramaticales y semánticas; (4) ambigüedad, expresiones idiomáticas, pragmática y matices culturales; y (5) validación independiente por hablantes competentes.
- Se auditaron los artefactos existentes: 120 borradores morfosintácticos base, 134 borradores regionales, 180 entradas contextuales y lotes originales de pragmática. Son candidatos asistidos por IA, no un motor integrado, corpus empírico ni gold.
- El kit MORPHOLOGY_SYNTAX_REVIEW_INTAKE define 1.284 espacios de revisión separados (nativa, regional y derechos). La existencia del kit no acredita revisiones recibidas ni aprobación.
- Se fijó el límite de integración: análisis lingüístico de lengua/contexto en RUNTIME-30; comprensión narrativa profunda permanece en COMPRENSIÓN-30.
- **Trabajo de código en esta tanda:** no se modificaron módulos TypeScript ni pruebas de runtime; esta tanda consolida alcance, estado y aceptación documental. La implementación end-to-end de las cinco capas sigue pendiente de evidencia por API pública.
- **Validación:** cambio documental; typecheck, build, tests y CI no ejecutados para este registro. No declarar PASS.
- **Permisos:** en esta tanda no se descargó ni incorporó material externo. La política vigente `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04` permite usar fuentes externas solo cuando licencia/derechos cubran la operación concreta y se mantenga trazabilidad; se debe verificar por fuente. Las pruebas de esta tanda no incorporaron corpus.
- **Próximos pasos:** definir contratos TypeScript versionados; implementar el primer recorrido integrado; añadir tests por idioma/variante y casos de abstención; recibir revisiones independientes y adjudicar discrepancias; actualizar el estado con CI real.

## 2026-12-03 — LNG-004A 0.3.9: fallos del host ICU/CLDR acotados

- Se encapsularon las consultas `Intl.Segmenter.supportedLocalesOf()` y `resolvedOptions()`: una excepción del runtime ahora produce `status: unavailable` y un código explícito, en lugar de escapar de la API.
- Se rechazan respuestas inválidas del registro de locales y locales resueltos vacíos; se mantiene la distinción frente a `locale-not-supported-by-runtime`.
- Se agregaron tres regresiones que cubren cuatro rutas: excepción al consultar soporte, excepción al resolver locale, respuesta no-array del host y locale resuelto vacío. Cada prueba restaura el descriptor original de `Intl.Segmenter`.
- La iteración de segmentos ya tenía manejo de excepciones; este cambio completa la protección de las fases previas del fallback zh/ja/th.
- Commit funcional: `8359e1fba0bc869f06046323455c63b6d47c8d09`. Versión del segmentador: **0.3.9**.
- La dependencia ICU/CLDR para palabra zh/ja/th permanece; no se afirma sustitución léxica ni cierre de RUNTIME-30. CI terminal aprobada: Área 1 [#47175937314](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47175937314), **2.047/2.047 PASS**; integración [#47175937443](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47175937443): Área 1 **2.047/2.047**, Área 2 **1.146/1.146**, Área 3 **2.303/2.303**, contratos reales **23/23**, todos success.

## 2026-12-03 — LNG-004C 0.1.1: grafemas propios UAX #29 / Unicode 18.0.0

- Sustituida la dependencia del auditor de grafemas respecto de `Intl.Segmenter` por un algoritmo propio con datos Unicode UCD 18.0.0 fijados.
- Generadas tablas reproducibles desde GraphemeBreakProperty, Extended_Pictographic e Indic_Conjunct_Break: 1.392, 156 y 483 rangos respectivamente.
- Integrada la ruta propia en `auditGraphemeBoundaries`, `segmentLanguageText(grapheme)` y la capacidad de `processLanguageDocument`; conservados texto literal, offsets UTF-16 y presupuestos.
- Añadida prueba de conformidad para los 853 casos oficiales, prueba de regeneración determinista y regresiones que deshabilitan `Intl.Segmenter` en auditor, segmentador y runtime público.
- Añadidos el generador `scripts/generate-unicode-grapheme-data.mjs` y la ficha `docs/UNICODE_GRAPHEME_UAX29.md`. Los datos conservan procedencia UCD/licencia; no se incorpora código de implementación de terceros.
- GB9c se actualizó a la regla UAX #29 revisión 49: InCB=Linker InCB=Extend* × InCB=Consonant; se añadió el caso oficial de conjunción sin consonante anterior.
- Versiones propuestas: segmentador 0.3.8, auditor 0.2.0, algoritmo 0.1.1, runtime 0.4.5.
- CI final aprobada en `f469c68fa07009270f022d58ac2967ef89b4b08d`: [Área 1 #47173153119](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47173153119), **2.044/2.044 PASS**; [integración transversal #47173153195](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47173153195), Área 1 **2.044/2.044**, Área 2 **1.146/1.146**, Área 3 **2.303/2.303**, integración **23/23**, todos los builds/tests y auditorías: success.
- Benchmark CI: lector ASCII 16/64 MiB 18,89/20,60 MiB/s; UTF-8 mixto 16 MiB 78,21 MiB/s; consumidor lento 1 MiB 11,77 MiB/s; un chunk pendiente máximo. Agregación hash/n-gram sintética: 97,42% menos operaciones y 7,19× speedup, hashes/frecuencias idénticos.
- Sigue pendiente la segmentación morfológica y la revisión gold/native; palabra zh/ja/th permanece host-backed. RUNTIME-30 no está completo.

## 2026-12-03 — LNG-004A 0.3.7: geresh/gershayim solo en abreviaturas declaradas

- Se restringió la unión de U+05F3 GERESH y U+05F4 GERSHAYIM a prefijos/formas exactas del inventario hebreo del proyecto. Se mantienen `ד״ר` y `גב׳`; una terminación no declarada como `שלום׳` deja el signo como puntuación separada.
- Se añadió una regresión unitaria de segmentador y otra por la API pública para el caso negativo, además de conservar las pruebas positivas.
- La comparación de inventario solo se ejecuta ante esos marcadores; no modifica el texto fuente y conserva cobertura/offsets UTF-16.
- Versión del segmentador: **0.3.7**; puntuación **0.2.4**; runtime **0.4.4**.
- CI Área 1 [#47168404760](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47168404760): **2.039/2.039 PASS**, build/typecheck y benchmarks.
- Integración cruzada [#47168404759](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47168404759): Área 1 **2.039/2.039**, Área 2 **1.143/1.143**, Área 3 **2.303/2.303**, integración real **23/23**; success.
- Alcance: evita absorber marcas no inventariadas; no certifica todos los usos lingüísticos hebreos ni completa RUNTIME-30.

## 2026-12-03 — RUNTIME: abreviaturas hebreas con geresh/gershayim

- Se extendió el tokenizador ortográfico para conservar U+05F3 GERESH (`׳`) y U+05F4 GERSHAYIM (`״`) dentro de abreviaturas hebreas declaradas (`גב׳`, `עמ׳`, `ד״ר`).
- La política de puntuación 0.2.4 clasifica las marcas internas como `pause-or-abbreviation`; mantiene el punto final opcional, no crea una frontera de oración y no convierte la coma posterior en abreviatura.
- Se precomputó el conjunto de signos candidatos por idioma para no recorrer el inventario de abreviaturas en cada signo de puntuación.
- Se añadieron pruebas unitarias para palabra/puntuación y regresiones sobre la API pública, offsets con emoji, reconstrucción y límites reales de oración. Se actualizó la prueba general de runtime para contar signos internos además del punto final opcional.
- Versiones: segmentación 0.3.6, puntuación 0.2.4, runtime 0.4.4.
- Validación: [Área 1 #47167599221](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47167599221) **2.037/2.037 PASS**; [integración cruzada #47167599466](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47167599466) **2.037 + 1.143 + 2.303 + 23 pruebas PASS**, workflow success.
- Alcance: avance técnico para las formas hebreas incluidas en el inventario; no certifica toda la ortografía regional ni añade morfología. RUNTIME-30 continúa abierto.

## 2026-12-03 — RUNTIME: equivalencia Unicode canónica en abreviaturas

- Se corrigió la clasificación del punto final de abreviaturas como `núm.` cuando el texto fuente usa una secuencia descompuesta equivalente (`nu\u0301m.`).
- La comparación exacta permanece como ruta rápida; la recuperación NFC solo se activa ante marcas Unicode próximas y está acotada a 64 unidades UTF-16 por lado. Los spans continúan sobre el texto literal, sin modificar el manuscrito.
- Se incrementó `LANGUAGE_PUNCTUATION_POLICY_VERSION` a **0.2.3**.
- Regresiones: analizador de puntuación y API pública `processLanguageDocument`, con prefijo emoji, offsets absolutos, límite de oración y reconstrucción exacta.
- Commits de la serie: implementación `a08c3a58`, pruebas corregidas `f5cf9187` y optimización/guard final `10a4e07b`.
- Validación final: [Área 1 #47165607279](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47165607279) **success**; [integración cruzada #47165607387](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47165607387) **success**, 19/19 pasos, incluidas las suites de las tres áreas y las pruebas reales 1→2→3.
- Nota de iteración: el primer intento del filtro de marcas no compiló por el escape de la expresión regular Unicode; se corrigió antes de la validación final. Los dos workflows citados corresponden al commit corregido y terminaron en verde.
- Alcance: esto mejora una regla candidata en RUNTIME; no aumenta el contador de aceptación integral de idiomas ni sustituye la revisión nativa/regional.

## 2026-12-02 — DATA-113: evaporación y condensación en 30 idiomas

Se añadieron 60 borradores originales asistidos por IA: 30 eventos de evaporación del agua líquida a vapor y 30 eventos de condensación del vapor en gotas. Cada idioma tiene un ejemplo de cada clase dentro de un mismo marco de observación (charco/camino de piedra y ventana fría). Se publicaron el JSONL, verificador, ocho pruebas y ficha técnica. La prevalidación confirmó 60 registros, 30/30 idiomas, 60 enunciados únicos y coincidencia exacta de los seis spans UTF-16 por registro.

DATA-113 complementa DATA-112 (congelación/fusión) sin reiterar esos procesos. Los registros permanecen como candidate, no corpus empírico, no gold y fuera de paquetes funcionales. Revisión competente/nativa, regional, cultural, derechos y privacidad pendiente. La CI del último commit debe consultarse antes de afirmar el éxito final de todas las suites.

## 2026-12-02 — DATA-112: transiciones de fase del agua

Se añadieron 60 borradores originales asistidos por IA: 30 eventos de congelación del agua y 30 eventos de fusión del hielo, uno de cada clase por idioma base. Se publicaron el JSONL, el verificador de cobertura/semántica/offsets UTF-16, ocho pruebas automatizadas y la ficha técnica. La prevalidación antes de publicar confirmó 60 registros, cobertura 30/30, 60 oraciones únicas y cero discrepancias en los seis spans por registro.

Este asiento registra la creación del lote; la CI del commit de cierre debe consultarse antes de afirmar el éxito de compilación o pruebas. Los datos siguen como candidate, no empíricos, no gold y sin integración. Revisión lingüística competente, regional, cultural, de derechos y privacidad pendiente.

## 2026-12-02 — DATA-111: eventos meteorológicos en 30 idiomas

Se añadieron 60 borradores originales asistidos por IA: 30 eventos de precipitación y 30 de viento fuerte, uno de cada clase por cada idioma base. Se publicaron JSONL, verificador, ocho pruebas y ficha técnica. La prevalidación confirmó 60 registros, 30/30 idiomas, 60 oraciones únicas y coincidencia exacta de todos los spans UTF-16 (oración, señal meteorológica, predicado, tiempo y lugar).

La CI de este commit aún debe finalizarse; este registro no anticipa su resultado. El contenido sigue como candidate, no corpus empírico, no gold y fuera de paquetes funcionales. Revisión nativa/regional, cultural, derechos y privacidad pendientes.

## 2026-12-02 — Corrección DATA-110 por duplicado interlingüístico

La primera ejecución de la suite de Carpeta 1 detectó una oración de escucha activa duplicada entre danés y noruego. Se corrigió la fila noruega a `Ja, jeg henger med.`, se recalcularon `utteranceSpan` y `turnCueSpan`, y la comprobación remota volvió a confirmar 60 registros, 30 idiomas, 60 enunciados únicos y cero discrepancias de offsets. La suite CI del commit correctivo aún debe finalizar; no se anticipa su resultado.

# Bitácora de desarrollo — Carpeta 1

## 2026-12-02 — DATA-110: gestión de turnos conversacionales

Se incorporó `own-original-turn-management-60-v0.1.0.jsonl` con 60 borradores originales asistidos por IA: 30 backchannels candidatos y 30 fórmulas de mantenimiento del turno, cubriendo los 30 idiomas base. Se añadieron verificador, ocho pruebas, ficha de datos, comando npm y referencias en README e instrucciones. El verificador valida la cobertura, unicidad, procedencia, clasificación funcional y offsets UTF-16 del enunciado y la señal.

La prevalidación de creación comprobó 60 registros, 30 idiomas y cero offsets inconsistentes. La validación Node/CI de este lote todavía debe ejecutarse; no se declara PASS anticipadamente. El lote no es corpus humano/empírico, gold ni integrado. Revisión nativa, pragmática regional, cultural, derechos y privacidad pendientes.

## 2026-11-30 — Segunda CI exitosa del adaptador DOCX 1.1.0

- **Workflow:** [Cross-area contract integration #46469633686](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46469633686), resultado `success` sobre el snapshot `5ad3a6a874555890370c23866441323ac7b70029`.
- **Build:** typecheck/build de las tres áreas aprobados.
- **Suites:** Área 1 **543/543**, Área 2 **495/495**, Área 3 **895/895**, integración real 1→2→3 **20/20**.
- **DOCX:** los tests 120–124 aprobaron individualmente las cinco categorías; el test 125 verificó `not-reported` sin afirmar ausencia. El total de Área 1 incluye estos seis escenarios.
- **Benchmark Área 1:** ASCII 16 MiB 15,22 MiB/s; ASCII 64 MiB 16,41 MiB/s; UTF-8 mixto 16 MiB 63,79 MiB/s; consumidor lento 1 MiB 10,64 MiB/s. Todos completos, rangos contiguos, máximo un bloque pendiente y cero al final; resultados específicos del runner.
- **Cierre:** se repitió la validación integrada sobre el commit que contiene los registros de cierre. La extensión DOCX 1.1.0 sigue VALIDADA. No cambia el pendiente estructural de extracción real del lector anfitrión.

## 2026-11-30 — Resultado de CI integrada: ING-023 DOCX 1.1.0 validada

- **Workflow:** [Cross-area contract integration #46469157319](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46469157319), resultado `success`.
- **Snapshot de ejecución:** `aefcabf18b28d62cf59bfc266952d3821c3515d9`; contiene el código del commit de Área 1 `aaec803896dc04d193e104af573f6119f0ed8af8`.
- **Build:** typecheck y build de Áreas 1, 2 y 3 aprobados.
- **Suites:** Área 1 **543/543**; Área 2 **495/495**; Área 3 **890/890**; integración real 1→2→3 **20/20**.
- **Pruebas DOCX nuevas:** pasaron los casos aislados `footnotes`, `endnotes`, `headers`, `footers` y `comments`; también pasó el caso sin omisiones que conserva `not-reported` sin afirmar ausencia demostrada.
- **Benchmarks Área 1 del mismo runner:** ASCII 16 MiB 19,04 MiB/s; ASCII 64 MiB 20,53 MiB/s; UTF-8 mixto 16 MiB 78,06 MiB/s; consumidor lento 1 MiB 12,04 MiB/s. Todos `complete`, rangos contiguos, máximo un bloque pendiente y cero al final.
- **Cierre:** el esquema canónico DOCX 1.1.0 y la propagación/semántica de cobertura auxiliar quedan VALIDADA por CI. Las métricas describen ese runner, no una garantía de rendimiento general.
- **Pendiente separado:** extracción efectiva del texto de notas/comentarios/encabezados/pies, con IDs, anclas y procedencia; aún requiere la ampliación del lector anfitrión por su propietario. No se marca como capacidad implementada por este commit.
- **Antecedente:** CI #46468704593 falló en typecheck/build de Área 3 y saltó las suites; la corrección concurrente posterior permitió esta ejecución exitosa. El fallo previo no se atribuye a Área 1.

## CI parcial de ING-023 — 2026-11-30

- **Commit evaluado:** `aaec803896dc04d193e104af573f6119f0ed8af8`.
- **Workflow:** [Cross-area contract integration #46468704593](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46468704593).
- **Dependencias:** instalación de dependencias completada.
- **Área 1:** `npm run typecheck` y `npm run build` terminaron correctamente en el paso secuencial del workflow.
- **Área 2:** typecheck/build también terminaron correctamente.
- **Área 3:** el build/typecheck se detuvo por errores fuera del alcance de Área 1: `src/narrative-preparation-audit.ts(230,23)` y `(236,23)` no encuentran `setupById` (el compilador sugiere `setupsById`); `src/narrative-preparation-finding-adapter.ts(36,7)` no incluye la clave `payoff-linked-setup-outside-thread` exigida por el tipo.
- **Consecuencia:** el job marcó el paso global de build como fallido y omitió las suites unitarias de las tres áreas y la integración cruzada. Por tanto, las 33 pruebas DOCX definidas en esta extensión **no se han ejecutado todavía**.
- **Estado honesto:** solo se confirma typecheck/build de Área 1 en ese snapshot. ING-023 extensión 1.1.0 permanece IMPLEMENTADA_SIN_VALIDAR hasta ejecutar las pruebas y la CI integrada; no se atribuyen los errores de Área 3 a esta modificación.
- **Límite de actuación:** no se modificó código de Área 3 ni archivos fuera de `1/`.
## 2026-11-30 — LNG-003A: preclasificador de evidencia por bloque

- **Propósito:** crear una capa de señales de idioma reproducible sin convertir escrituras compartidas en identificaciones.
- **Módulo/API:** `src/language-evidence-candidates.ts`, `collectLanguageEvidenceCandidates(input)`, exportado desde `src/index.ts`.
- **Señales:** compatibilidad de scripts según LNG-001 y una lista inicial de marcadores léxicos curados internamente para las 30 lenguas.
- **Evidencia:** token literal, token normalizado solo para comparación, offsets UTF-16 absolutos, identidad y revisión de origen.
- **Abstención:** idioma siempre `und`; variantes `not-evaluated`; sin score probabilístico ni confianza no calibrada.
- **Protecciones:** límite de texto 256 Ki UTF-16; tokens, candidatos y spans limitados; estados parciales y errores explícitos.
- **Pruebas/documentación:** `tests/language-evidence-candidates.test.mjs`, `docs/LANGUAGE_EVIDENCE_CANDIDATES.md`, actualización de backlog y estado.
- **Validación:** typecheck/build/CI pendientes sobre un mismo snapshot.


### LNG-003A — primera CI y corrección de expectativa

- CI #46361213848, commit inicial de implementación b4918db9ccf2f86e9ab4c7b65ffb989f90c3a10c.
- Typecheck/build: áreas 1/2/3 aprobadas.
- Suites: Área 1 476/477; Área 2 473/473; Área 3 841/841; integración 18/18.
- Única falla: rankea marcadores léxicos sin convertir el conteo en confianza; esperaba al menos cinco marcadores españoles distintos, pero la lista curada y la frase de fixture contienen cuatro (la, está, el, noche).
- Cambio: la prueba ahora exige exactamente cuatro marcadores para ese fixture. El módulo y su política de abstención no cambian.
- Validación: nueva CI pendiente. No se eleva el estado a validado hasta que Área 1 apruebe el total.


## 2026-11-30 — Validación integrada de LNG-003A

- **Implementación:** commit `b4918db9ccf2f86e9ab4c7b65ffb989f90c3a10c`; API exportada `collectLanguageEvidenceCandidates(input)`.
- **Corrección de fixture:** commit `93bd66c441bd54665d196c2261245285e89acb7c`. La primera CI #46361213848 registró Área 1 476/477 porque el texto de prueba contenía cuatro marcadores españoles distintos, no cinco. Se corrigió la expectativa a cuatro; no cambió la lógica de producción.
- **Workflow final:** [Cross-area contract integration #46361396493](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46361396493).
- **Validación:** typecheck/build 1/2/3 aprobados; Área 1 **477/477**, Área 2 **473/473**, Área 3 **841/841**, integración cruzada **18/18**.
- **Alcance validado:** preclasificación de evidencia por escritura y marcadores curados, offsets UTF-16 absolutos, límites, serialización, inmutabilidad y abstención.
- **Límite:** la salida sigue en `und`; no detecta variantes, cambio de idioma por oración, citas, nombres, morfología o segmentación CJK/Thai. No se declara soporte operativo de los 30 idiomas.
- **Siguiente fase:** LNG-003B, corpus legal, métricas, calibración de umbrales y política de abstención por idioma/variante.


## 2026-11-30 — LNG-003B: harness de evaluación de cobertura de candidatos

- **Módulo/API:** `src/language-candidate-evaluation.ts`, `evaluateLanguageCandidateDataset(input)`, exportado desde `src/index.ts`.
- **Contrato del corpus:** datasetId, versión, procedencia, `rightsReviewed: true` y fixtures con identidad de origen, clase single/mixed/unknown e idiomas gold del catálogo.
- **Métricas:** recall de candidatos micro/macro, recall por idioma, recuperación completa de mezcla, amplitud media, candidatos no esperados y candidate rate sobre textos unknown.
- **Límites:** 500 fixtures, 2 Mi UTF-16 agregados; hereda límites de LNG-003A por fixture.
- **Seguridad epistemológica:** candidate recall no es exactitud de detección; candidatos no esperados no se declaran falsos positivos definitivos; assignment count siempre 0.
- **Pruebas:** cobertura de etiquetas, derechos, procedencia, fixtures, presupuestos, estado parcial, fuentes inválidas, determinismo e inmutabilidad.
- **Documentación:** `docs/LANGUAGE_CANDIDATE_EVALUATION.md`, backlog y estado actualizados.
- **Validación:** pendiente de typecheck/build/CI sobre un mismo SHA.


## 2026-11-30 — LNG-003B: corrección de estrechamiento y precisión de candidatos

- **Compilación:** la CI sobre `9cc8feb298f661d0c202fc0f6f006de422726b13` detectó que TypeScript no estrechaba la unión discriminada de `LanguageEvidenceResult` con la comparación agrupada de estados. Se cambia a una guarda estructural `"error" in evidenceResult`; la salida pública no cambia.
- **Métrica de precisión:** se incorpora candidate precision global y por idioma sobre fixtures single/mixed con etiquetas gold completas, junto con conteo de candidatos previstos/adicionales por idioma.
- **Corrección de denominador:** candidatos de fixtures `unknown` ya no contaminan las métricas de sobreinclusión ni precision gold; su tasa y presencia siguen informándose por separado.
- **Regresión añadida:** se compara el mismo fixture etiquetado solo y acompañado de un fixture unknown que produce candidatos; precision y sobreinclusión deben permanecer idénticas.
- **Validación:** pendiente de nueva CI; no se declara compilado ni aprobado en este registro.


## 2026-11-30 — LNG-003B: propagación efectiva de límites por fixture

- **CI previa:** build/typecheck 1/2/3 aprobados; Área 1 487/488 (una falla), Área 2 473/473, Área 3 845/845 e integración cruzada 18/18.
- **Hallazgo:** el fixture de parcialidad ya declaraba `limits.maxTokens`, pero LNG-003B no reenviaba ese objeto a LNG-003A. La suite demostró que el resultado permanecía `complete` en lugar de `partial`.
- **Corrección:** se tipa el campo opcional `limits` de cada fixture con `LanguageEvidenceLimits` y se reenvía al preclasificador. Los errores de límites inválidos se propagan como rechazo explícito.
- **Pruebas:** se conserva la prueba original de parcialidad (sin relajar su expectativa) y se añade una regresión de límites fuera de rango por fixture.
- **Validación:** nueva CI pendiente sobre el commit que contiene esta corrección.


## 2026-11-30 — Validación CI de LNG-003B

- **Commit validado:** `ed0c0d90ffb5749c068dd866e87f6a6ed11b2f61`.
- **Workflow:** [Cross-area contract integration #46363075309](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46363075309), concluido con éxito.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Suites:** Área 1 **488/488**; Área 2 **473/473**; Área 3 **863/863**; integración cruzada **18/18**.
- **Benchmark Área 1:** los cuatro escenarios (baseline 16 MiB, baseline 64 MiB, UTF-8 mixto 16 MiB y consumidor lento 1 MiB) finalizaron en `complete`; los rangos fueron contiguos y el máximo de fragmentos de entrada pendientes fue 1 en todos.
- **Cierre:** LNG-003B queda validado como harness de evaluación de recuperación/precisión de candidatos y presupuestos. No valida la detección de idioma real ni añade soporte operativo a ningún idioma: el corpus representativo y su revisión experta siguen pendientes.


## 2026-11-30 — LNG-003C: métricas estratificadas del evaluador

- **Objetivo:** impedir que los promedios globales oculten brechas por idioma, formato, género, tamaño de bloque, escritura o dirección.
- **Entrada:** `strata.format` y `strata.genre` opcionales del corpus; los metadatos son declarativos y se validan. No se adivina el formato ni el género.
- **Dimensiones derivadas:** banda de longitud a partir de unidades UTF-16 reales (short ≤1.024; medium 1.025–10.240; long >10.240), escritura observada por Unicode y flujo direccional de LNG-003A.
- **Salida:** grupos deterministas con soporte, recall y precisión gold, más candidate rate para unknown; unknown queda fuera de los denominadores gold por estrato.
- **Límite:** no mide variantes (LNG-003A no las evalúa), ni convierte escritura/dirección en idioma. Las métricas no sustituyen corpus legal y revisión experta.
- **Pruebas nuevas:** agrupación multi-dimensión, normalización del género, bandas UTF-16, soporte unknown y rechazo de metadatos malformados.
- **Validación:** pendiente de typecheck/build, suite completa y CI de esta revisión.


## 2026-11-30 — LNG-003C: normalización robusta de etiquetas de género

La revisión del primer corte detectó que el patrón de espacios consecutivos en `normalizeGenre` estaba escapado de más. Se corrige para colapsar secuencias reales de whitespace tras NFC y trim. La regresión de estratos ahora combina etiquetas equivalentes con mayúsculas y espacios repetidos. La validación CI de esta corrección queda pendiente.

## 2026-11-30 — LNG-003C: validación integrada de métricas estratificadas

- **Implementación:** commit `71d4c5542b0aef1aa9cd689573a7558b2c77b790`; el snapshot integrado posterior `81a66c0311618bd2209c96f50f87ae1a447e4e2a` contiene esa implementación sin cambios en `1/`. Entre ambos SHA solo se corrigió una prueba de `3/`.
- **CI:** [Cross-area contract integration #46364095452](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46364095452), éxito.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Suites:** Área 1 **491/491**; Área 2 **473/473**; Área 3 **864/864**; integración cruzada **18/18**.
- **Benchmark de ingesta (runner CI):** ASCII 16 MiB **14,80 MiB/s**; ASCII 64 MiB **15,96 MiB/s**; UTF-8 mixto 16 MiB **61,75 MiB/s**; consumidor lento 1 MiB **10,22 MiB/s**. Los cuatro escenarios finalizaron en `complete`, con rangos contiguos y máximo de un fragmento de entrada pendiente. Son mediciones de ese runner, no promesas de rendimiento general.
- **Corrección de normalización:** etiquetas de género normalizadas a NFC, trim, colapso de whitespace y minúsculas; prueba de equivalencia para espacios múltiples y mayúsculas.
- **Alcance validado:** cálculo reproducible de métricas por formato/género declarados, longitud UTF-16, escritura y flujo direccional; separación de unknown; budgets; orden determinista.
- **Límite:** fixtures de prueba sintéticos; todavía no se ha medido exactitud real con corpus lingüístico representativo y revisado por expertos. Variante no detectada; asignación de idioma sigue en cero y la salida del preclasificador continúa siendo `und`.
- **Incidencia intermedia:** el primer workflow de `71d4c55` falló en un test de `3/` (esperaba 28 capacidades y el adaptador reportaba 3). La revisión de Área 3 corrigió ese test; la CI integrada posterior quedó verde. No se modificó `3/` desde Área 1.


## 2026-11-30 — LNG-003C: exportación de tipos en el barrel público

La revisión de integración detectó que las nuevas interfaces y tipos de estratificación estaban disponibles en el módulo, pero no en `src/index.ts`. Se reexportan `LanguageCandidateDocumentFormat`, `LanguageCandidateLengthBand`, `LanguageCandidateStratumDimension`, `LanguageCandidateFixtureStrata` y `LanguageCandidateStratumMetrics` desde el punto de entrada público. No cambia la lógica ni la versión 1.1.0. Revalidación CI pendiente.


## 2026-11-30 — LNG-003D: manifiesto metadata-only y verificación incremental

- **Módulo/API:** `src/language-corpus-manifest.ts`; `validateLanguageCorpusManifest` y `verifyLanguageCorpusDigest`, exportadas desde `src/index.ts`.
- **Manifiesto:** procedencia, revisión global de derechos/privacidad, titular/licencia/atribución por registro, clasificación PII, etiquetas gold/variantes con referencias de revisión, script/dirección, hash y longitud.
- **Prevención de leakage:** particiones development/validation/test; un documento fuente no cruza particiones; hash idéntico duplicado se rechaza; doble revisión gold por registro.
- **Integridad:** SHA-256 incremental por AsyncIterable, sin concatenación de bytes; límites para bytes totales, chunks y tamaño de chunk; estado mismatch/unavailable/rejected diferenciado.
- **Privacidad:** el manifiesto rechaza campos no admitidos para que no se inserten textos, cuerpos o extractos. No contiene corpus ni hace solicitudes externas.
- **Pruebas:** primera CI: Área 1 505/506 por un fixture que llamó al validador con un array en vez de un objeto manifiesto; la implementación devolvió correctamente rejected. Se corrige el wrapper del test y se amplían casos del límite agregado, chunks no binarios y campos inesperados de verificación.
- **CI adicional:** Área 2 476/477 en una prueba del registro de extractores (no pertenece a Área 1); Área 3 868/868 e integración 18/18 aprobaron.
- **Estado:** revalidación pendiente; no declarar aún LNG-003D validado.


## 2026-11-30 — LNG-003D: vinculación de texto canónico y aislamiento por partición

- Se revisó el avance concurrente del commit `e6e09ae2aa77235f3e846ab1209a28947a76d7e2` sin sobrescribirlo: el esquema pasa a 1.1.0 y se añade `evaluateLanguageCorpusPartition`.
- La primera CI de esa ampliación aprobó build/typecheck y las áreas 2/3, pero el test de Área 1 quedó rojo. Se identificó una aserción obsoleta de versión y una prueba de partición que no construía el manifiesto.
- Se corrige la aserción y se exige el error exacto `document-partition-leakage`. Se añade prueba positiva de varios segmentos del mismo archivo original en una misma partición.
- El hash del archivo original se permite compartir entre segmentos solo para el mismo documento, revisión, partición y byteLength; se rechaza su reutilización desde otro documento o revisión. El hash del texto canónico permanece individual por segmento.
- Documentación ampliada para diferenciar integridad del archivo original e integridad del texto extraído. La evaluación no devuelve el texto; variantes gold permanecen sin medir por el preclasificador actual.
- CI de la nueva revisión pendiente; no se declara validación hasta comprobar el snapshot publicado.


## 2026-11-30 — LNG-003D: corrección de fixture para digest canónico

La CI #46366544843 confirmó typecheck/build 1/2/3, Área 2 482/482, Área 3 868/868 e integración 19/19. Área 1 pasó 512/513. La única falla usaba texto alterado con longitud UTF-16 diferente, por lo que el validador devolvió correctamente `canonical-text-length-mismatch` antes del chequeo de hash. El fixture se ajusta a un cambio de igual longitud (`moon` → `Mars`) para probar de forma aislada `canonical-text-digest-mismatch`; la prueba separada de longitud se conserva. Nueva CI pendiente.


## 2026-11-30 — LNG-003D: CI integrada aprobada y alcance de validación

- CI integrada #46366732789, commit `709bf72a5f753113de00737af7a7ce29b6215278`: typecheck/build 1/2/3 aprobados; Área 1 513/513, Área 2 482/482, Área 3 868/868 e integración 19/19.
- Se validó el manifiesto 1.1.0, la separación de digest del archivo original frente al texto canónico, la integridad de registros por segmento y la evaluación explícita de una partición. La salida no devuelve el texto.
- Se corrigió la última prueba SHA-256 usando un texto de igual longitud UTF-16, que permite comprobar el fallo de digest tras superar la comprobación de longitud. No se alteró el orden de validación.
- Benchmarks CI (medición del runner): ASCII 16 MiB 15,18 MiB/s; ASCII 64 MiB 16,47 MiB/s; UTF-8 mixto 16 MiB 63,11 MiB/s; consumidor lento 1 MiB 10,37 MiB/s. Todos complete, rangos contiguos, máximo 1 chunk pendiente.
- **Límite explícito:** fixtures sintéticos; sin corpus externo ni revisión experta real, sin calibración de variantes ni mejora afirmada de soporte operativo de los 30 idiomas. Próximo prerrequisito: corpus con permiso y gold revisado.


## 2026-11-30 — LNG-004A: primer segmentador por locale

- Reutiliza Intl.Segmenter nativo (sin dependencias) con granularidades grapheme, word y sentence.
- Exige LNG-001 para word/sentence; no usa el locale del sistema. Mixed requiere franjas absolutas completas y validación de fronteras de grafema.
- Preserva texto literal/offsets UTF-16; presupuestos y parcialidad son explícitos.
- El runtime puede variar por ICU/CLDR; no se afirma detección, morfología ni cobertura validada de 30 idiomas.
- Quince escenarios nuevos definidos; pendientes de CI sobre el snapshot publicado.


## 2026-11-30 — LNG-004A: validación integrada

- CI #46368141247, commit `58571b9960f345f4256a9fb3065d5cae52112140`: typecheck/build de las tres áreas y suites integradas aprobados.
- Resultados: Área 1 528/528; Área 2 485/485; Área 3 875/875; integración 20/20.
- Los quince nuevos casos del segmentador pasaron junto a la suite del paquete. Se verificaron los escenarios CJK/Thai, árabe con marcas, texto mixed explícito, offsets UTF-16, límites de grafema, rechazo de tags no catalogados y parcialidad.
- Benchmarks runner: ASCII 16 MiB 19,06 MiB/s; ASCII 64 MiB 20,62 MiB/s; UTF-8 mixto 16 MiB 79,29 MiB/s; consumidor lento 1 MiB 11,77 MiB/s. No se observó más de un fragmento pendiente y los rangos fueron contiguos en los cuatro escenarios.
- **Límite:** la prueba valida el contrato de integración con Intl.Segmenter, no exactitud por idioma ni cobertura productiva. ICU/CLDR varía por runtime; no hay corpus gold externo ni revisión lingüística humana.

## 2026-11-30 — ING-023: intervalos de encabezados DOCX como candidatos verificables

- **Hallazgo:** el lector DOCX anfitrión ya produce intervalos lineales por encabezado (`chapters`), pero el adaptador canónico solo conservaba el título y el rango del párrafo. Esa omisión perdía información de alcance útil para las áreas posteriores.
- **Decisión:** conservar el intervalo como `readerSpanStartUtf16` / `readerSpanEndUtf16` dentro de `CanonicalDocxHeadingCandidate`, junto al rango del párrafo. No convertirlo en nodo canónico `chapter`: el estilo/outline no basta para confirmar semántica o jerarquía narrativa.
- **Validación de entrada:** se exige correspondencia uno-a-uno entre párrafos con headingLevel e intervalos del lector; se comprueban índice, párrafo origen, título literal, nivel, inicio, fin exacto en el siguiente encabezado, límites UTF-16 y registro fallback cuando no hay encabezados.
- **Pruebas añadidas:** cinco casos para intervalos de dos niveles, fin desplazado, título distinto, candidato omitido y documento sin encabezados; la suite DOCX pasa de 23 a 28 escenarios definidos.
- **Archivos modificados:** `src/canonical-docx-adapter.ts`, `tests/canonical-docx-adapter.test.mjs`, `docs/CANONICAL_DOCX_ADAPTER.md`, `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md`, `BITACORA_DE_DESARROLLO.md` (todos dentro de `1/`).
- **Validación:** la ejecución integrada de typecheck/build/suite y los checks cruzados queda pendiente de CI sobre el commit que agrupa código, pruebas y documentación. No se declara ING-023 validado antes de ese resultado.
- **Límites:** no se modificó el lector anfitrión, no se analiza OOXML adicional, no se confirman capítulos y no se modifica ningún archivo fuera de `1/`.

## 2026-11-30 — ING-023: coherencia de fixtures tras primera CI

- **CI #46463929536:** typecheck/build de las tres áreas aprobados; la suite unitaria del área 1 falló. Las suites de las áreas 2 y 3 finalizaron correctamente; la integración cruzada seguía ejecutándose al registrar esta corrección.
- **Diagnóstico por inspección del fixture:** los escenarios nuevos que alteraban el estilo de un párrafo no actualizaban el `styleId` de su referencia OOXML correspondiente; el escenario sin encabezados eliminaba el estilo del párrafo, pero lo dejaba en la referencia. El adaptador rechazó correctamente la inconsistencia `docx-source-reference-mismatch`.
- **Corrección:** los fixtures ahora mantienen sincronizados los metadatos de párrafo y referencia. No se cambia ni relaja ninguna validación de producción.
- **Estado:** nueva suite y CI integrada pendientes de ejecutar sobre el commit corregido. ING-023 continúa IMPLEMENTADA_SIN_VALIDAR hasta obtener resultado verde.

## 2026-11-30 — Resultado de CI de ING-023

- **Snapshot:** `24bde48eb997cff97b7c670ef72bf6b5be531ff1`.
- **CI:** [Cross-area contract integration #46464335369](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46464335369). Typecheck/build de áreas 1/2/3 aprobados; suite unitaria de Área 1 aprobada; suite de Área 2 aprobada; integración real cruzada aprobada.
- **Fallo global:** la suite unitaria de Área 3 falló; el workflow concluyó `failure`. No se atribuye ese fallo al trabajo de Área 1 ni se declara verde la CI global.
- **Cierre del entregable:** ING-023 queda VALIDADA en Área 1. Los 28 escenarios de `canonical-docx-adapter.test.mjs` se ejecutaron dentro de la suite del área con resultado satisfactorio.
- **Próximo pendiente DOCX:** contenido auxiliar (notas al pie/finales, encabezados, pies y comentarios) sigue omitido por el lector y mantiene el estado parcial correspondiente; la ampliación requerirá respetar la propiedad del lector anfitrión y no duplicar OOXML.


## 2026-11-30 — LNG-010 validado: perfil de sidecars auxiliares PDF

- **Commit de implementación:** `954498d7deb04f7757ca97cf41132cae11c5cf8c`.
- **CI integrada:** [#46467134816](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46467134816), resultado `success`.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Suites:** Área 1 **538/538**; Área 2 **495/495**; Área 3 **887/887**; integración cruzada **20/20**. Los 36 escenarios de LNG-010 forman parte de la suite validada de Área 1.
- **Implementación:** anotaciones y AcroForm ahora se perfilan como sidecars independientes. Se preservan offsets UTF-16 locales, geometría y procedencia disponibles; página 0 identifica AcroForm documental sin widget. Los contadores del cuerpo se siguen agregando solo desde páginas.
- **Presupuestos:** límites separados para bloques y referencias auxiliares, con presupuesto total UTF-16 compartido con el texto de páginas y referencias del cuerpo. Cada omisión queda contabilizada y tipada.
- **Límites pendientes:** OCR de PDF escaneado, UBA completo/layout de columnas, detector de idioma y validación por corpus de los 30 idiomas no quedan cubiertos por este cambio.
- **Archivos:** `src/canonical-pdf-script-profile.ts`, `src/index.ts`, `tests/canonical-pdf-script-profile.test.mjs`, documentación técnica, inventario, backlog, plan, estado y bitácora; solo dentro de `1/`.


### LNG-004B — nota de alcance y sincronización

Este incremento añade la orquestación por documento canónico sin alterar el contrato común 1.0.0 ni archivos de las áreas 2/3. El inventario maestro y la matriz mantienen sus copias compartidas; la sincronización documental con las otras áreas queda como tarea de coordinación, no se aplica unilateralmente.


## 2026-11-30 — LNG-004B validado por CI integrada

- **Implementación:** `src/canonical-document-language-segmentation.ts`; API y tipos públicos en `src/index.ts`.
- **Regresión de fixture:** la primera CI tenía una prueba negativa de solapamiento ineficaz: el encabezado ya empezaba en UTF-16 0 y reasignarlo a 0 no creaba un solapamiento. Se corrigió el fixture para retroceder el inicio del párrafo un UTF-16, manteniendo su excerpt literal, y cubrir el separador anterior. El código de producción no se relajó.
- **CI final:** [Cross-area contract integration #46474538852](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46474538852), snapshot `02afd80360d188e92199dd09a5c68785b3572fc0`, **success**.
- **Typecheck/build:** áreas 1/2/3 aprobadas.
- **Suites:** Área 1 **560/560**; Área 2 **495/495**; Área 3 **908/908**; integración cruzada **20/20**.
- **Benchmarks Área 1:** ASCII 16 MiB **19,01 MiB/s**; ASCII 64 MiB **20,55 MiB/s**; UTF-8 mixto 16 MiB **79,29 MiB/s**; consumidor lento 1 MiB **11,68 MiB/s**. Todos completos, rangos contiguos, máximo un chunk pendiente y cero al final; son muestras del runner.
- **Estado:** LNG-004B VALIDADA en el runtime de CI. No se promueve detección LANG-03 ni cobertura gold/humana de los 30 idiomas/870 pares.


## 2026-11-30 — LNG-003E: evidencia candidata por oración

- **Objetivo:** extender la preclasificación LNG-003A a una granularidad más fina, conservando la procedencia de cada señal.
- **Diseño:** dividir cada bloque en oraciones mediante `Intl.Segmenter`; procesar cada tramo con el colector existente; devolver segmentos literales, offsets UTF-16 absolutos, perfil de escritura/dirección y candidatos por oración.
- **Decisión de seguridad:** no añadir heurísticas para seleccionar un idioma final. Todas las salidas mantienen `und`; ninguna cuenta de marcadores se expresa como score o confianza.
- **Runtime:** se solicita locale `und`. Si el entorno resuelve la petición al locale predeterminado, la salida queda parcial y lo declara. No ocultar variaciones entre Node, navegador, WebView y Electron.
- **Recursos:** texto limitado a 256 Ki UTF-16, máximo predeterminado de 512 oraciones, 16.384 tokens, 8.192 registros candidatos y 8.192 spans de evidencia. Los límites se pueden reducir dentro de máximos públicos.
- **Pruebas:** 11 casos escritos para recuperación por oración, RTL/escritura compartida, offsets con astrales, reconstrucción, cada presupuesto agregado, texto vacío, rechazo de entrada y determinismo/inmutabilidad.
- **Archivos:** módulo nuevo, exportaciones públicas, suite nueva y documentación dentro de `1/`; no se modifican contratos comunes ni carpetas de otras áreas.
- **Validación al registrar:** pendiente de typecheck, build, `node --test tests/*.test.mjs`, benchmark y CI integrada sobre el commit publicado. No se declara la operación validada todavía.
- **Siguiente paso:** corregir cualquier regresión que identifique la CI y, una vez verde, registrar el snapshot y los resultados exactos. La evaluación con corpus autorizado seguirá siendo requisito antes de cualquier detector.


### LNG-003E — corrección tras la primera CI

- **Workflow fallido:** [#46478345111](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46478345111), commit `1352e33139b0adfb678cfc3901ad4038e51867f7`.
- **Resultado exacto:** npm install de áreas 1/2/3 completado. El typecheck del Área 1 falló con TS2339 para propiedades disponibles solo en `LanguageEvidenceSuccess`. No comenzaron typechecks/builds posteriores; las suites e integración fueron omitidas.
- **Diagnóstico:** TypeScript 5.9.3 no estrechó la unión mediante la comparación OR de los estados `rejected` y `unavailable`, ya que `status` está expresado como dos uniones de literales.
- **Cambio:** reemplazar la condición por `"error" in candidateResult`, que discrimina por la propiedad exclusiva de `LanguageEvidenceFailure`. Los tipos del módulo y del módulo existente permanecen intactos.
- **Validación posterior:** pendiente de nuevo typecheck/build/suite/CI. No se da por corregido hasta observar esos resultados.


### LNG-003E — segundo ajuste después de CI

- **Workflow:** [#46478732751](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46478732751), commit `241d6a1adf52419f1276a36b18f31bff2602d168`.
- **Typecheck/build:** las tres áreas aprobaron.
- **Pruebas:** Área 1 570/571; Área 2 495/495; Área 3 937/937; integración 20/20.
- **Diagnóstico único:** la prueba de locale de reserva comprobó que `result.warnings` incluyera el locale predeterminado, pero el módulo solo había añadido ese detalle a `sentence.warnings`. El estado global ya era partial y el locale resuelto ya se exponía.
- **Cambio:** agregar la misma advertencia al resumen global. No cambia la selección de locale ni oculta la dependencia ICU/CLDR; hace coherente la advertencia global con la granular.
- **Validación posterior:** pendiente de ejecutar de nuevo.


### LNG-003E — bloqueo de integración externo y reanudación

- **CI:** [#46479208288](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46479208288), commit `a9161db89c5ca853d6e7d0d9c36de68f1e405587`.
- **Resultado:** typecheck/build del Área 1 pasaron. El typecheck del Área 2 falló con TS1127/TS1131 en `2/src/narrative-object-events.ts`, líneas 15 y 92; la suite del Área 1 y las pruebas posteriores quedaron omitidas.
- **Causa observada en ese snapshot:** secuencias de caracteres `\\n` dentro del fuente donde se esperaban saltos de línea reales.
- **Responsabilidad:** Área 2. Área 1 no modificó ni reemplazó archivos de esa carpeta.
- **Desbloqueo observado:** commit del propietario del Área 2 `39d8e9ff4508bb9dc0f26c3b403f5899bc19ef93`; la versión vigente en `main` ya no contiene el formato inválido.
- **Próximo paso:** nueva CI integrada para ejecutar las 571 pruebas del Área 1 y confirmar la composición cruzada. LNG-003E sigue sin validarse hasta recibir ese resultado.



## LNG-003E — validación integrada final — cierre técnico de LNG-003E

- **Workflow:** [Cross-area contract integration #46479959504](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46479959504).
- **Commit probado:** `cf20659e3ee37cc46f73d20cccc231c417a92b3b`.
- **Resultado:** SUCCESS. Instalación, typecheck/build de las áreas 1/2/3, suites unitarias e integración finalizaron correctamente.
- **Conteos exactos:** Área 1 **571/571**; Área 2 **502/502**; Área 3 **941/941**; integración **20/20**.
- **Benchmark Área 1:** ASCII 16 MiB 15,15 MiB/s; ASCII 64 MiB 15,72 MiB/s; UTF-8 mixto 16 MiB 63,45 MiB/s; consumidor lento 1 MiB 10,29 MiB/s. Todos los escenarios informaron `complete`, rangos contiguos, máximo un fragmento pendiente y cero pendientes al finalizar.
- **Cierre:** LNG-003E queda VALIDADA en el alcance técnico de la operación, del tipado, del build y de las regresiones de contrato. Los benchmarks se registran como mediciones puntuales del runner.
- **Decisión de alcance:** la implementación conserva `und` y no asigna idioma por oración. No se promueven LANG-02/LANG-03, el estado de los 30 idiomas ni los 870 pares; el detector calibrado requiere corpus autorizado y evaluación humana.
- **Siguiente paso:** ampliar la evidencia por suboración/franjas mixtas solo después de definir corpus y criterios de aceptación; no inferir idioma final a partir del conteo de marcadores.



## 2026-11-30 — Auditoría de reutilización de lectores anfitriones

**Objetivo:** cerrar la inspección requerida antes de añadir lectores o repetir lógica de extracción.

**Fuentes revisadas (solo lectura):**
- narrative-book-ingestion.ts: lectura binaria, TXT/Markdown, BOM, charset y límite de archivo.
- narrative-book-file-ingestion.ts: despachador EPUB/DOCX/PDF/TXT y paso al ingestor común.
- narrative-epub-ingestion.ts: OPF/manifest/spine, referencias XHTML y pagebreaks.
- narrative-docx-ingestion.ts: WordprocessingML, estilos, párrafos, tablas, pagebreaks y flags de omisiones auxiliares.
- narrative-pdf-ingestion.ts: páginas, fuentes, streams, XObjects, anotaciones/AcroForm, navegación y outline.
- narrative-zip-container.ts: validación de rutas, directorio central, límites, DEFLATE y CRC.
- Adaptadores canónicos EPUB/DOCX/PDF y validador de evidencia OCR de Área 1.

**Decisión de implementación:** no reemplazar ni copiar ningún lector. Reutilizar sus resultados mediante los adaptadores canónicos. No incorporar parser de terceros ni servicio OCR remoto. Se identificó que el despachador de archivo está exportado pero no hay llamada observada desde HostEngineApi/LiteraryEngine; tampoco existe en la CI actual una prueba demostrada del recorrido lector anfitrión→adaptador canónico.

**Brechas documentadas:** lectura del archivo acumulada antes de parsear; recursos no lineales/TOC de EPUB; extracción de historias auxiliares DOCX; OCR local/rasterizador; límites de layout/bidi PDF. Los límites por formato, superficie de pruebas, SHA de módulos y decisiones se encuentran en docs/AUDITORIA_REUTILIZACION_LECTORES_ANFITRION.md.

**Validación del snapshot de referencia:** CI integrada #46486001669, typecheck/build 1/2/3 aprobados, Área 1 571/571, Área 2 518/518, Área 3 941/941 e integración 21/21. Los resultados no equivalen a ejecutar el paquete del anfitrión ni a probar fidelidad con libros reales.

**Próximo paso:** ING-024 — preparar fixtures JSON serializables de las salidas de lectores y pruebas de conformidad para los adaptadores canónicos. No importar módulos ajenos ni editar rutas fuera de 1/.


## 2026-11-30 — ING-024: implementación del puente de conformidad

**Objetivo:** convertir las formas serializables de salida de los lectores anfitriones a modelos canónicos sin duplicar extracción ni importar código de otras carpetas.

**Implementación:**
- src/host-reader-canonical-bridge.ts incorpora cuatro entradas públicas: texto TXT/Markdown, EPUB, DOCX y PDF digital.
- El texto lineal recibido se representa como snapshot UTF-8 derivado; readTextDocument, segmentTextDocument y buildCanonicalTextDocumentModel crean el mapa y la estructura canónicos.
- EPUB genera un snapshot por capítulo/spine, DOCX el snapshot del cuerpo y PDF el snapshot del texto digital de páginas; después se invocan los adaptadores canónicos existentes.
- src/index.ts exporta funciones, constantes y tipos.
- tests/host-reader-canonical-bridge.test.mjs agrega 12 escenarios: JSON round-trip, texto Markdown/TXT y astrales, UTF-16 malformado, referencias/spine EPUB, omisiones no lineales, estilos/párrafos DOCX, cinco estados de cobertura, páginas/coordenadas/sidecars/navegación PDF y rechazos por discrepancias.

**Decisión de offsets:** el mapa byte↔UTF-16 pertenece a los bytes UTF-8 del texto derivado, no a los bytes originales del archivo. El tamaño original se conserva en metadatos independientes. Los offsets UTF-16 del texto son exactos; los locators de origen siguen siendo los que entregó cada lector.

**Límite de las pruebas:** las fixtures son contratos JSON independientes; ninguna prueba ejecuta readNarrativeEpubFile, readNarrativeDocxFile, readNarrativePdfFile ni ingestNarrativeBookFile del anfitrión. No se modifica su código ni se conecta de forma unilateral a HostEngineApi/LiteraryEngine.

**Estado al preparar el commit:** IMPLEMENTADO_SIN_VALIDAR. La validación final se registra más abajo con el resultado de CI del mismo commit.


### ING-024 — validación integrada final

- **Commit:** 502cb77c138f8a42246602ba15395ffbdc0eed93.
- **Workflow:** [Cross-area contract integration #46488761943](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46488761943), resultado SUCCESS.
- **Typecheck/build:** aprobados para áreas 1, 2 y 3.
- **Pruebas:** Área 1 583/583; Área 2 524/524; Área 3 941/941; integración real 21/21. Los 12 nuevos tests del puente pasan dentro de Área 1.
- **Benchmarks:** ASCII 16 MiB 21,74 MiB/s; ASCII 64 MiB 23,38 MiB/s; UTF-8 mixto 16 MiB 85,85 MiB/s; consumidor lento 1 MiB 12,54 MiB/s. En todos: complete, rangos contiguos, máximo 1 entrada pendiente y cero al final.
- **Cierre:** ING-024 VALIDADA para construcción de snapshots derivados y adaptación de salidas serializables. Los fixtures no ejecutan parsers del anfitrión; la conexión real de la importación sigue pendiente de integración explícita y coordinación.


## 2026-11-30 — ING-025: composición conservadora del libro TXT/Markdown

Se cerró una asimetría del puente ING-024: las fuentes EPUB, DOCX y PDF ya devuelven un libro canónico mediante sus adaptadores, mientras que TXT/Markdown solo producía un documento canónico. Se añadió buildCanonicalTextBookFromHostReaderOutput, que reutiliza la construcción documental y compone un libro de un único documento, orden 0 y sin contenedores editoriales.

No se infieren capítulos a partir de títulos Markdown, líneas numeradas ni heurísticas textuales. El libro mantiene el título solicitado o, en su defecto, el nombre base del archivo. El mapa byte↔UTF-16 sigue correspondiendo solo al UTF-8 derivado, y el tamaño original se guarda separadamente.

Se añadieron tres tests positivos/negativos; la suite del puente suma 15 escenarios. Versión del puente: 1.1.0. Validación pendiente de CI integrada del snapshot exacto.


## 2026-11-30 — ING-025 validada: libro canónico TXT/Markdown

**Implementación:** commit 7b79db22adb4b75f7400a5f7cb45f6218f7e1dfd. API buildCanonicalTextBookFromHostReaderOutput, exportada desde src/index.ts. Versión del puente 1.1.0.

**Validación integrada:** CI [#46490952583](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490952583), snapshot bc90378c0b594a0765feeb7267df8991c78ccd3e, SUCCESS. Typecheck/build 1/2/3 aprobados; Área 1 586/586, Área 2 534/534, Área 3 943/943 e integración 21/21. Los 15 escenarios de la suite del puente pasaron.

**Historial de CI:** la primera ejecución del código, #46490446391, pasó typecheck/build, Área 1 586/586, Área 3 941/941 e integración 21/21, pero Área 2 tuvo un fallo en el caso de truncamiento de candidatos. Área 1 no modificó esos tests ni código. Tras el ajuste de la fixture por el responsable de Área 2, la CI posterior #46490952583 pasó con 534/534. No se modificó ninguna ruta de Área 2 desde esta tarea.

**Cierre:** ING-025 VALIDADA para composición de libro canónico TXT/Markdown de un documento. No infiere capítulos ni partes y no cambia el alcance del mapa byte↔UTF-16 derivado.


## 2026-11-30 — ING-026: navegación EPUB normalizada y locators

Se amplió `canonical-epub-adapter.ts` para recibir navegación declarada por el lector anfitrión como sidecar serializable opcional. La forma distingue listas TOC, page-list y landmarks, conserva IDs/orden/padres/hrefs, y clasifica los destinos como recurso lineal del spine, recurso no lineal, no resuelto o URI externo. El adaptador coteja los destinos lineales contra el `archivePath` y el `spineIndex` ya importados; el resultado vincula únicamente esos destinos verificados a un `documentId`.

Se añadieron controles de integridad para IDs duplicados, padres inexistentes o de otro tipo, órdenes hermanos repetidos, ciclos/huérfanos, profundidad superior a 128, más de 100.000 entradas, destinos contradictorios y estados de cobertura incompatibles. Una navegación parcial se propaga al estado del libro. La ausencia de `source.navigation` significa que el dato no se informó; `not-present` significa que el lector confirmó que no hay mapa.

También se endurecieron los locators: `archivePath` debe ser miembro ZIP relativo ya normalizado, sin traversal, segmentos vacíos, barras invertidas, controles o prefijo de unidad. Los href internos deben ser URI relativos; se permiten `../`, query y fragmentos porque el lector resuelve el OPF, pero no se copian como path sin resolver. URI externos se conservan solo como metadatos http/https/mailto y nunca se abren.

**Decisión editorial:** el TOC se mantiene en un sidecar. El nivel del árbol, su rótulo o su orden no autorizan a crear nodos chapter/part/volume. El adaptador tampoco convierte la etiqueta de navegación en evidencia literal del cuerpo.

**Pruebas preparadas:** 9 escenarios nuevos en `canonical-epub-adapter.test.mjs` y un escenario nuevo en `host-reader-canonical-bridge.test.mjs`. El adaptador EPUB pasa de 26 a 35 escenarios; el puente, de 15 a 16. La propuesta de integración del productor anfitrión queda en `docs/PROPUESTA_NAVEGACION_EPUB.md`. No se modificó el lector anfitrión ni otros directorios.

**Estado al crear este commit:** IMPLEMENTADO_SIN_VALIDAR. La ejecución local no está disponible en este entorno; typecheck, build, suite completa y CI integrada deben validarse sobre el snapshot publicado. Aun con CI verde, el contrato de Área 1 no acredita que el lector anfitrión real ya genere navegación.


## 2026-11-30 — ING-026: cierre de validación integrada

**Commit de código y pruebas:** `92fb88eba72487a9980ba4ab20ae9e653f206785`.  
**Snapshot validado:** `b23a619d4c0ee359e3ef7e77e6162ea1d324388f`, que contiene el commit de implementación y mantiene intactos los archivos del Área 1.  
**CI:** [Cross-area contract integration #46494697008](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46494697008), resultado **SUCCESS**.

- Type-check y build de áreas 1/2/3 aprobados.
- Área 1: 596/596; Área 2: 539/539; Área 3: 958/958.
- Integración real: 21/21.
- Suite específica del adaptador EPUB: 35/35 (9 nuevos casos de ING-026).
- Suite del puente lector: 16/16 (1 nuevo caso de ING-026).
- La primera ejecución integrada #46494417772 y el reintento #46494516102 fallaron por tres aserciones de la suite de diálogo del Área 3, no por Área 1. El equipo del Área 3 corrigió esos fixtures/expectativas; la ejecución posterior #46494697008 pasó íntegramente. Área 1 pasó 596/596 en las tres ejecuciones consideradas.

**Cierre:** ING-026 VALIDADA en el alcance del adaptador Área 1, sus locators, el sidecar de navegación normalizado y los contratos/fixtures serializables. No significa que la navegación real de un EPUB ya se esté extrayendo: el lector anfitrión todavía no emite `source.navigation`. Su integración se mantiene pendiente de coordinación y no se modificó desde esta carpeta.


## 2026-11-30 — ING-027: contrato consumidor DOCX de historias auxiliares

Se añadió `canonical-docx-auxiliary-adapter.ts` como validador puro de un sidecar serializable opcional que debe producir el lector DOCX anfitrión. El adaptador canónico consume la salida desde `source.auxiliaryStories` sin reabrir DOCX, ZIP, relaciones ni XML.

El contrato declara las cinco categorías footnotes/endnotes/headers/footers/comments y diferencia extracted, partial, not-present, omitted y not-reported. Una historia conserva ID original, orden, path del paquete ya resuelto, relación OPC opcional, texto literal, bloques, estilos, anclas y metadatos disponibles. El estado unresolved exige razón explícita. El contador omittedCount debe coincidir con cada booleano heredado de omisión.

Las notas se vinculan mediante body-reference; los comentarios mediante body-range, incluso entre párrafos; encabezados y pies mediante section-reference con default/first/even y direct/inherited. Los bloques de texto y sus offsets XML se mantienen en espacios separados. Roles de separador/continuación en notas quedan como metadatos, no como contenido autoral. El sidecar se conserva fuera del cuerpo y no altera sus offsets ni el modelo del libro.

**Compatibilidad:** sin sidecar, salida DOCX 1.1.0 y comportamiento previo; con sidecar, salida 1.2.0 y auxiliaryContent separado, ligado a documento fuente, documento cuerpo y revisión. El contrato común 1.0.0 no cambia.

**Pruebas preparadas:** 13 nuevos escenarios del adaptador DOCX (42 total) y 2 del puente lector (18 total). Se cubren categorías, secciones heredadas, comentarios cross-paragraph, roles especiales, celdas, estados, límites, traversal, IDs/órdenes duplicados, extractos/offsets adulterados, UTF-16 inválido y JSON round-trip.

**Límite:** el lector anfitrión continúa devolviendo los indicadores booleanos de omisión y no emite todavía `auxiliaryStories`. No se modificó ninguna ruta fuera de `1/`. Estado antes de CI: IMPLEMENTADO_SIN_VALIDAR.


## 2026-11-30 — ING-027: resultado de validación CI

**Implementación:** commit \`a0b599141c5cabd15c2db1b3c17ce29f6009280c\`.  
**CI integrada:** [Cross-area contract integration #46497860157](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497860157), snapshot de implementación, resultado **SUCCESS**.

- Type-check y build de áreas 1/2/3: aprobados.
- Área 1: **611/611**; DOCX **42/42**; puente lector **18/18**.
- Área 2: **546/546**.
- Área 3: **989/989**.
- Integración real: **21/21**.
- Fallos: **0** en las cuatro suites.
- El consumidor del sidecar auxiliar DOCX 1.0.0 y el resultado canónico DOCX 1.2.0 quedan **VALIDADOS** en Área 1.

La CI valida fixtures serializables y la lógica de consumo. No ejecuta \`readNarrativeDocxFile\` ni demuestra que el lector produzca las historias auxiliares desde las relaciones/partes OOXML. Esa tarea sigue pendiente de coordinación con el propietario del lector y no se modificó fuera de \`1/\`.


## 2026-11-30 — cierre de LNG-008 y LNG-009 por CI

Se corrigió el estado documental de los perfiles de escritura por documento y libro tras verificar sus 52 escenarios en la CI integrada #46497860157 (snapshot a0b599141c5cabd15c2db1b3c17ce29f6009280c, SUCCESS). Type-check/build 1/2/3 aprobaron; Área 1 611/611, Área 2 546/546, Área 3 989/989 e integración 21/21.

LNG-008: profileCanonicalDocumentScripts, 25/25 escenarios. Recorre nodos terminales del orden canónico, evita contar dos veces contenedores de listas, conserva offsets UTF-16/procedencia, valida integridad de cobertura y respeta presupuestos/estados parciales.

LNG-009: profileCanonicalBookScripts, 27/27 escenarios. Sigue el orden editorial del libro, valida documentos/identidades/revisiones, comparte presupuestos globales y mantiene cobertura parcial y mezcla de scripts sin inferir idioma.

**Cierre:** ambos hitos quedan VALIDADA como capacidades técnicas de escritura/dirección por documento y libro. No son detectores de idioma; no hay corpus gold ni validación de los 30 idiomas/870 pares. Los límites de OCR, bidi de presentación y perfiles espaciales permanecen.

## 2026-11-30 — ING-028: composición canónica de evidencia OCR por página

**Objetivo:** entregar a las áreas posteriores un documento/libro canónicos cuando un productor OCR local ya haya procesado un PDF escaneado, sin simular que Área 1 dispone todavía del motor que reconoce imágenes.

**Implementación:**
- Nuevo `src/canonical-pdf-ocr-adapter.ts`: `buildCanonicalPdfOcrImport` recibe identidad del libro/documento, checksum PDF declarado y un manifiesto con exactamente una entrada por página.
- Cada sidecar de página vuelve a validarse usando `buildLocalOcrPageEvidence`. Se comprueba identidad proyecto/documento/revisión, nombre/tamaño/hash declarado del PDF, número de página y geometría PDF.
- Las omisiones requieren código cerrado y motivo. Se distinguen `no-text` y `omitted`; ninguna página se pierde silenciosamente.
- Se construye texto OCR UTF-8 derivado y un libro/documento canónicos. Las páginas conservan rangos UTF-16 absolutos, base para traducir offsets del sidecar, separadores explícitos, geometría y evidencia original. Se propaga estado parcial y cobertura agregada.
- No mezcla el texto digital del PDF, no infiere idioma (permanece `und`), no ordena por coordenadas, no convierte píxeles a puntos y no recalcula hashes al carecer de bytes originales.
- Se añadieron 20 escenarios en `tests/canonical-pdf-ocr-adapter.test.mjs` y exportaciones en `src/index.ts`.

**Archivos de Área 1:** `src/canonical-pdf-ocr-adapter.ts`, `src/index.ts`, `tests/canonical-pdf-ocr-adapter.test.mjs`, `docs/CANONICAL_PDF_OCR_ADAPTER.md`, `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`, `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md` y esta bitácora.

**Validación al preparar el commit:** la suite focalizada contiene 20 pruebas; typecheck, build y workflow CI del nuevo snapshot todavía pendientes. No se afirma ejecución local: el entorno de trabajo usa GitHub como editor/commit remoto y la clonación local había fallado por DNS.

**Pendiente fuera de esta tarea:** rasterizador local, backend OCR instalable, modelos con hashes verificados, conservación de binarios raster, corpus legal multilingüe, CER/WER/calibración e integración de PDF híbrido. Este commit solo cierra el consumidor/compositor de sidecars OCR.

### Validación posterior de ING-028 — 2026-11-30

La implementación base se publicó en `ef09c6d6d6e8d4033322f697ecd69ff80b5a64b7`. Typecheck/build 1/2/3 aprobaron y Área 1 pasó **631/631**, incluidos los 20 escenarios nuevos (tests 251–270). Área 3 pasó **1004/1004** y la integración real **21/21**. En esa primera ejecución el Área 2 quedó 550/555 por cinco fallos localizados en `2/tests/built-in-handlers.test.mjs`; el mismo conjunto fallaba en el run del padre `fcbd1819508ebb4fb3f9aec83c0b3e351d6dce29` (#46500824220), por lo que no fue una regresión de ING-028.

El propietario del Área 2 corrigió esas aserciones dentro de su carpeta. Sin modificar los archivos de Área 1, el snapshot descendiente `2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4` pasó la [CI integrada #46501149828](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46501149828): typecheck/build 1/2/3 aprobados; Área 1 **631/631**, Área 2 **555/555**, Área 3 **1004/1004** e integración **21/21**.

**Resultado:** ING-028 queda **VALIDADA** como compositor/consumidor de evidencia OCR local. Se cierra el contrato de composición, no el motor OCR: rasterización local, reconocimiento, recursos de modelo, almacenamiento de imágenes y corpus de precisión permanecen pendientes.

## 2026-11-30 — ING-029: planificador y orquestador de rasterización PDF local

**Objetivo:** preparar el control de recursos y la transformación geométrica que necesita un renderer PDF local, sin duplicar el parser anfitrión ni incorporar un servicio o motor de terceros.

**Implementación:**
- Nuevo `src/local-pdf-rasterizer.ts`: plan de render con identidad/revisión, SHA-256, CropBox, UserUnit, rotación, DPI, dimensiones y presupuestos. Exporta mapeo puntual y rectangular PDF→raster usando la matriz del plan.
- Orquestador con backend local inyectado: verifica firma/hash del PDF, trabaja sobre una copia, una sesión, una página a la vez, verifica mutación de la fuente, PNG, CRC, dimensiones, SHA, límites y entrega serializada a consumidor local; cierra recursos en `finally`.
- Estados complete/partial/cancelled; errores por página conservados; páginas fallidas no desaparecen; callback de progreso no interrumpe la rasterización.
- Default 300 DPI, 16 Mpx/página, 200 Mpx totales, 64 MiB PNG/página, 512 MiB total y 256 MiB estimados pico. Máximos duros limitados por contrato.
- Tests nuevos: `tests/local-pdf-rasterizer.test.mjs` (28 pruebas diseñadas, renderer falso y PNGs sintéticos).

**Archivos del área:** `src/local-pdf-rasterizer.ts`, `src/index.ts`, `tests/local-pdf-rasterizer.test.mjs`, `docs/LOCAL_PDF_RASTERIZER.md`, `docs/PROPUESTA_INTEGRACION_RASTERIZACION_PDF.md`, inventario maestro, backlog, plan, estado y esta bitácora.

**Decisiones/límites:** no se implementó un PDF renderer, parser, OCR, almacenamiento de imágenes ni dependencia externa. El lector PDF auditado expone ancho/alto/rotación pero no CropBox/UserUnit en su salida pública; se documenta el cambio de integración requerido y no se modificó el anfitrión. El CRC/chunks/IHDR PNG no garantiza que el flujo DEFLATE se pueda decodificar; un renderer real y decoder deben validarlo. El backend debe demostrar ejecución local y asignaciones internas por debajo del presupuesto. Estado al publicar: IMPLEMENTADO_SIN_VALIDAR; la operación PDF escaneado/OCR permanece PARCIAL.

### Validación de ING-029 — CI #46503881674

El primer workflow [#46503734780](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46503734780) falló durante typecheck/build por TS2339: `aborted` no existía en el tipo genérico `object` de `input.signal`. Se corrigió el guard en `src/local-pdf-rasterizer.ts` mediante narrowing estructural explícito y un alias local, commit `cd653311e37e9946b027fc0f8fc463b16f83c059`. No se debilitó ninguna prueba ni se tocó otra carpeta.

La CI repetida [#46503881674](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46503881674), sobre el SHA exacto `cd653311e37e9946b027fc0f8fc463b16f83c059`, terminó **SUCCESS**:
- typecheck/build de áreas 1/2/3: aprobados;
- Área 1: **659/659**, incluidos los **28/28** tests ING-029 (escenarios 482–509);
- Área 2: **555/555**;
- Área 3: **1012/1012**;
- integración real: **21/21**.

**Cierre:** ING-029 queda **VALIDADA** para planificador, matriz, validación SHA/PNG y control de ejecución por página sobre un renderer local inyectado. Los tests usan renderer falso y PNG sintético. No demuestran que exista un renderer PDF real ni una rasterización fiel; CropBox/UserUnit y backend local real siguen como dependencias. La capacidad OCR completa continúa parcial.


## 2026-11-30 — ING-030: endurecimiento de la validación PNG raster

**Objetivo:** impedir que el orquestador local entregue una página PNG cuya estructura externa sea coherente pero cuyos datos IDAT no puedan decodificarse o no correspondan a scanlines válidas.

**Archivos modificados dentro de 1/:**
- src/local-pdf-rasterizer.ts: inspección IHDR ampliada, offsets IDAT, descompresión incremental zlib/DEFLATE, longitudes de filas/filtros y pasadas Adam7; manejo explícito de decoder no disponible y cancelación.
- tests/local-pdf-rasterizer.test.mjs: fixtures PNG configurables y escenarios de checksum, datos cortos/largos, filtros, IDAT fragmentado, Adam7 y distintas profundidades/tipos de color.
- docs/LOCAL_PDF_RASTERIZER.md: contrato de validación y límites actualizados.
- docs/INVENTARIO_MAESTRO_CAPACIDADES.md, docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md, PLAN_DE_TRABAJO.md, ESTADO_Y_PROGRESO.md y esta bitácora: alcance y estado ING-030 documentados.

**Decisiones:**
- Se utiliza DecompressionStream("deflate") estándar del runtime y ReadableStream para procesar IDAT sin dependencia externa y sin concatenar una copia del PNG.
- Se mide la salida incrementalmente y se rechaza al superar la longitud teórica de scanlines; no se almacena un bitmap descomprimido completo.
- No se reconstruyen píxeles: los filtros y longitudes se validan, pero la fidelidad visual continúa siendo responsabilidad del renderer/decoder final.
- No se modifica el lector anfitrión ni ningún archivo fuera de 1/.

**Validación:** los casos nuevos quedan incorporados a la suite npm del área. La ejecución local del paquete completo y la CI del snapshot quedan pendientes antes de declarar el hito VALIDADO.

**Próximo paso:** publicar este cambio dentro de 1/, ejecutar typecheck/build/suite e inspeccionar el resultado de CI integrada. Corregir cualquier fallo sin debilitar los casos adversos y registrar el SHA/suites exactas. Después, continuar la evaluación coordinada del renderer PDF local y la geometría CropBox/UserUnit, sin copiar ni modificar el lector anfitrión.


### ING-030 — primera ejecución de CI y corrección de tipos

La primera ejecución de la integración [#46506710832](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46506710832) se detuvo en typecheck antes de compilar o ejecutar pruebas. Reportó dos incompatibilidades de tipos: (1) las definiciones DOM de TypeScript modelan el writable de DecompressionStream como BufferSource, mientras pipeThrough esperaba el mismo tipo genérico de Uint8Array; (2) los dos nuevos códigos de error todavía no figuraban en la unión del resultado público por página.

Se corrige el límite de tipos con un narrowing de transformación explícito a ReadableWritablePair<Uint8Array, Uint8Array>, sin cambiar los bytes entregados ni su procesamiento; se incorporan invalid-png-image-data y png-decoder-unavailable a la unión literal de códigos de error. No se elimina ni modifica ninguna aserción de prueba. La validación de este segundo snapshot queda pendiente.

### Resultado final de ING-030 — CI integrada #46506884842

La corrección de tipos se publicó en `2234b891200ff7054b9e7632fdbe8080d1e67656`. La [CI integrada #46506884842](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46506884842) terminó **SUCCESS** sobre ese SHA exacto.

- Typecheck/build de las áreas 1, 2 y 3: aprobados.
- Área 1: **662/662** pruebas; suite `local-pdf-rasterizer.test.mjs`: **31/31**.
- Área 2: **562/562**; Área 3: **1020/1020**; integración real: **21/21**.
- Fallos: **0**.

La primera ejecución #46506710832 se detuvo en typecheck por TS2345 (tipo de la transformación DecompressionStream/pipeThrough) y TS2322 (códigos de error nuevos no incluidos en el tipo público). La corrección explícita de tipos quedó registrada y la segunda ejecución superó todas las etapas. No se omitieron pruebas ni se aflojaron validaciones.

**Cierre:** ING-030 queda **VALIDADA** en su alcance: IDAT zlib/DEFLATE, checksum, longitud/filtros de scanline, Adam7 y formatos de color/profundidad cubiertos por fixtures. No equivale a reconstrucción de píxeles, renderer PDF real ni OCR operativo. Esas dependencias permanecen PARCIALES.


## 2026-11-30 — LNG-001 1.1.0: ampliación del parser BCP 47

**Objetivo:** conservar estructura de tags BCP 47 más allá de idioma/script/región sin convertir parseabilidad sintáctica en soporte operativo.

**Archivos:** `src/language-catalog.ts`, `src/index.ts`, `tests/language-catalog.test.mjs`, `docs/LANGUAGE_CATALOG.md`, `ESTADO_Y_PROGRESO.md` y esta bitácora.

**Decisiones:** parser propio TypeScript de RFC 5646, sin dependencias ni snapshot IANA. Reconoce extlangs, script, región, variants, extensions, private-use y 26 grandfathered. La resolución mantiene allowlist explícita y cero fallback.

**Límite:** no valida pertenencia/estado IANA, Prefix, Preferred-Value o semántica de extensiones. No detecta idioma ni aumenta la cobertura operativa.

**Validación:** se añadieron pruebas adversas; typecheck/build/suite/CI integradas pendientes. No se marca VALIDADA hasta inspeccionar el workflow del snapshot exacto.


### Incidencia de integración: resolver LNG-001 1.1.0 y segmentador LNG-004

La CI #46511301539 falló en typecheck (`src/language-segmenter.ts:103`): el consumidor asumía que todo estado distinto de `catalogued` tenía `error`, pero las nuevas ramas `private-use-only` y `unsupported-grandfathered-tag` exponen `explanation`. El fix implementa un switch exhaustivo: und/mul, private-use-only, grandfathered y estados con error reciben razones propias. No se modifica el resolver ni se hace fallback. Se añaden pruebas de regresión del segmentador para esos tres casos. Revalidar todo el snapshot en CI antes de cerrar.


### Segundo diagnóstico de CI LNG-001/LNG-004 — run #46511566498

Resultados de #46511566498: typecheck/build 1/2/3 success; Área 1 **673/675**, Área 2 success, Área 3 success e integración real **21/21**. Fallos exactos:
1. `language-catalog.test.mjs`: la expectativa `/no se afirma validez IANA/i` no coincidía con la frase `no se aplica fallback ni se afirma...`; se hace explícita la frase no-fallback sin cambiar la semántica.
2. `language-segmenter.test.mjs`: parseInput cortaba antes de consultar el resolver y devolvía el texto genérico para private-use-only y grandfathered. Se reemplaza por el motivo que genera `resolveLocale`, con granularidad y tag solicitados preservados. La ruta sigue rechazando ambos casos.

Área 2, área 3 e integración cruzada aprobaron en esa ejecución. La corrección se debe validar con una nueva CI completa; no se marca el incremento como validado todavía.


## Resultado de validación LNG-001 1.1.0 — CI #46511898787

- Snapshot de código validado: `8c4e09c59c3ea377033f68e791d9bbfb0abd7027`.
- Workflow: [Cross-area contract integration #46511898787](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46511898787), **SUCCESS**.
- Typecheck/build de áreas 1, 2 y 3: aprobados.
- Área 1: **675/675**; Área 2: **574/574**; Área 3: **1030/1030**; integración real: **21/21**; fallos: **0**.
- Suites focalizadas: `language-catalog.test.mjs` con 27 casos y `language-segmenter.test.mjs` con 16; pasaron extlangs, variantes, extensiones, private-use, grandfathered, duplicados y propagación explícita de motivos.
- Incidencias previas: #46511301539 detectó la suposición de `error` para estados explicativos; #46511566498 mostró dos fallos de expectativa/ruta temprana. Se corrigieron sin eliminar pruebas ni permitir fallback.
- **Cierre:** gramática sintáctica BCP 47 y resolución conservadora del catálogo **VALIDADAS en el alcance descrito**. La pertenencia al registro IANA/Prefix/Preferred-Value, la detección del idioma y la cobertura operativa por variante/idioma siguen pendientes.


## 2026-11-30 — LNG-003F: recolección conservadora de evidencia regional

**Objetivo:** abrir una primera capacidad de análisis de variantes BCP 47 sin convertir vocabulario o grafías aisladas en una decisión de locale.

**Archivos:** nuevo `src/language-variant-evidence.ts`, exportaciones públicas en `src/index.ts`, pruebas `tests/language-variant-evidence.test.mjs`, ficha técnica `docs/LANGUAGE_VARIANT_EVIDENCE.md`, más inventario, backlog, plan, estado y bitácora.

**Cobertura:** seis tags iniciales en-US/en-GB, pt-BR/pt-PT y es-ES/es-MX. La API conserva spans literales UTF-16, tipos de marcador, contadores, presupuestos, omisiones y ambigüedad de marcadores de variantes opuestas de la misma lengua. Las demás variantes del catálogo se informan como no evaluadas.

**Decisiones de seguridad:** el idioma permanece `und`; no se emite score, confianza ni umbral. No se usan marcadores débiles para es-AR/es-419. La presencia de una palabra puede provenir de una cita, diálogo o tema regional; los resultados son solo evidencia para revisión.

**Validación:** implementada; typecheck/build/tests/CI pendientes sobre el snapshot publicado. No declarar detector regional ni soporte de variantes operativo.


## Validación integrada LNG-003F — CI #46514401499

- **Commit de implementación:** `62d88ec1e62bb8b375300146c3882b5f2b2c681b`.
- **Snapshot completo validado:** `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`; el commit concurrente que lo completa modificó solo `2/src/built-in-handlers.ts`, sin alterar `1/`.
- **Workflow:** [Cross-area contract integration #46514401499](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401499), **SUCCESS**.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **687/687**; Área 2 **587/587**; Área 3 **1030/1030**; integración real **21/21**; fallos **0**.
- **LNG-003F:** los **12/12** casos de `tests/language-variant-evidence.test.mjs` pasaron dentro de la suite de Área 1. Se cubrieron marcadores ortográficos ingleses, lexicales portugueses y españoles, ambigüedad, tags no evaluados, offsets, Unicode, límites, parcialidad, determinismo e inmutabilidad.
- **Incidencia previa y separación de áreas:** la primera CI #46514130702 pasó 1/1/3 y la integración, pero falló 4/587 en Área 2: tres pruebas de `action-relation-graph-handler.test.mjs` y una de `extractor-registry.test.mjs`. La corrección quedó en el commit independiente `52f1c6269ec0e69b2ae6f20148f2a096f734e1de` de Área 2; la nueva CI pasó todas las suites. Área 1 no modificó ni sustituyó esos archivos.
- **Cierre de alcance:** LNG-003F queda **VALIDADA como recolector de evidencia candidata** para los seis tags declarados, no como detector ni asignador de variantes. El idioma sigue `und`. La cobertura de las demás variantes, corpus gold por región, métricas de recall/precision, calibración y revisión humana permanecen pendientes.


## 2026-11-30 — LNG-003G: evaluación de evidencia regional contra corpus gold

**Objetivo:** hacer medible la recuperación de los marcadores regionales existentes sin convertirla en detección automática ni alterar el comportamiento del recolector.

**Archivos:** `src/language-corpus-evaluation.ts`, `src/index.ts`, `tests/language-corpus-evaluation.test.mjs`, `docs/LANGUAGE_CORPUS_VARIANT_EVALUATION.md`, `docs/LANGUAGE_VARIANT_EVIDENCE.md`, backlog, inventario, plan y estado.

**Decisiones:** mantener el evaluador de corpus como única frontera de entrada; primero verificar manifiesto, partición, longitud UTF-16, bytes UTF-8 y SHA-256; luego recorrer solo registros con gold regional. Limitar comparaciones a candidatos del mismo idioma base. Medir misses solo en lecturas completas. No llamar precisión a los candidatos extra ni tratar citas como falsos positivos.

**Implementación:** nuevas métricas por tag y por registro; lista de tags gold no evaluados; estado complete/partial/not-evaluated; presupuesto agregado default 262.144 tokens, máximo 1.048.576; límite por registro heredado de LNG-003F; nuevo schema de respuesta 1.1.0. No se devuelve texto fuente.

**Pruebas incorporadas:** recuperación positiva, variante gold ausente, candidatos de variante adicional, ambigüedad del mismo idioma, tag fuera de los seis cubiertos, corpus sin etiquetas regionales, agotamiento de presupuesto, entradas de límites inválidas, determinismo/inmutabilidad y ausencia de fuga del texto. Typecheck/build/tests/CI quedan pendientes hasta validar el snapshot publicado.

**Límites:** el corpus sintético demuestra el arnés y sus contratos, no la calidad regional real. No se ajusta el léxico y no se valida idioma/variante, ningún perfil global ni par de traducción.


## Validación integrada LNG-003G — CI #46516144262

- **Commit validado:** `8288e839283a0f8834b3a77f3d92ba1999365e71`.
- **Workflow:** [Cross-area contract integration #46516144262](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46516144262), resultado **SUCCESS**.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **695/695**; Área 2 **587/587**; Área 3 **1033/1033**; integración real **21/21**; fallos **0**.
- **Cobertura nueva:** los ocho escenarios agregados en `tests/language-corpus-evaluation.test.mjs` quedaron incluidos en la suite de Área 1: recuperación positiva, candidato adicional, ambigüedad, gold fuera de cobertura, ausencia de gold, presupuesto agotado, rechazo de límites y determinismo/privacidad.
- **Cierre técnico:** LNG-003G queda **VALIDADA por CI** para evaluar recuperación de evidencia candidata frente a gold regional, con los límites y seis tags documentados. No es detector ni asignador de variantes, no calibra confianza y no acredita calidad lingüística real.
- **Pendiente lingüístico:** corpus autorizado, gold regional adjudicado, revisión humana y evaluación estratificada. No se promueve ningún idioma de los 30 ni ninguna de las 870 direcciones de traducción.


## 2026-11-30 — LNG-003G: regresión para gold mixto

**Objetivo:** asegurar que el manifiesto puede declarar más de una variante regional sin que el evaluador trate como miss una etiqueta que el recolector aún no cubre.

**Prueba:** un registro multilingüe con `goldVariantTags: ["en-GB", "es-AR"]` y texto con marcadores en-GB/en-US. Se valida que `en-GB` se recupere, `es-AR` quede no evaluado, el registro/global permanezcan partial, no aumenten misses para `es-AR` y `en-US` quede como candidato adicional.

**Interpretación:** candidateEvidenceRecall se calcula sobre gold completamente examinado y dentro del alcance; si un registro tiene gold fuera de alcance, la respuesta global deja de ser complete. La métrica no debe interpretarse como recall de la lista gold completa hasta evaluar todas sus etiquetas.

**Archivos:** `tests/language-corpus-evaluation.test.mjs`, `docs/LANGUAGE_CORPUS_VARIANT_EVALUATION.md`, inventario, backlog, plan, estado y esta bitácora.

**Validación:** pendiente typecheck/build/CI del snapshot actualizado.


**Restricción confirmada del contrato:** un registro puede declarar como máximo una variante gold por idioma base. Por eso la regresión válida usa `en-GB` + `es-AR` (bases distintas) y no `en-GB` + `en-CA` (misma base, rechazado por el manifiesto).


## 2026-11-30 — ING-003: soporte UTF-32LE/BE

**Alcance:** ampliar decodificación y trazabilidad byte↔UTF-16 sin introducir terceros ni cambiar bytes/texto fuente.

**Archivos funcionales:** `src/text-document-reader.ts`, `src/byte-utf16-offset-map.ts`, `src/text-document-stream-reader.ts`. **Pruebas:** los tres archivos de test asociados al lector completo, mapa y lector incremental. **Documentación:** `TEXT_DOCUMENT_READER.md`, `BYTE_UTF16_OFFSET_MAP.md`, `TEXT_DOCUMENT_STREAM_READER.md`, backlog, inventario, plan y estado.

**Reglas:** los BOM UTF-32 tienen cuatro bytes y se prueban antes que UTF-16 por su prefijo ambiguo. UTF-32 sin BOM solo se permite si el caller declara LE/BE. No se adivina codificación ni se cambia el fallback UTF-8 estricto. UTF-32 representa un scalar por cuatro bytes; supplementary scalars se convierten a dos unidades UTF-16. Los sustitutos y valores fuera de U+10FFFF se rechazan.

**Streaming:** espera los cuatro bytes completos antes de resolver BOM; conserva bytes pendientes entre chunks; nunca corta un scalar; el cursor sube a schema 1.1.0 y valida offsets alineados con UTF-32 para impedir reanudar dentro de un scalar.

**Pruebas preparadas:** lectura completa LE/BE, BOM/endianess, encoding explícito sin BOM, U+FEFF interno, valores inválidos/truncados, offsets directos/inversos, chunks byte a byte, límites UTF-16 y cursor serializado. Typecheck/build/CI integrados aún pendientes al registrar este paso.


## Corrección y cierre de la regresión LNG-003G — 2026-11-30

El fixture multilingüe quedó actualizado a `en-GB` + `es-AR`: `pt-PT` pertenece a los seis tags soportados por el colector y no debe usarse como ejemplo de cobertura ausente. `es-AR` queda correctamente listado como no evaluado. La suite confirma el resultado y fue validada en CI 46518962044.


### Validación CI del snapshot UTF-32 — 2026-11-30

- Commit de código y pruebas validado: b18b9255d32296958e56ace582e86d05c5bf2cda.
- Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46518962044 — SUCCESS.
- Typecheck y build: áreas 1, 2 y 3 aprobadas.
- Pruebas: Área 1 710/710; Área 2 587/587; Área 3 1033/1033; integración cruzada 21/21. Fallos: 0.
- Cierre: la ampliación UTF-32LE/BE queda VALIDADA TÉCNICAMENTE en el lector TXT/Markdown completo, mapa byte↔UTF-16, streaming y cursor de reanudación 1.1.0.
- Alcance que sigue parcial: no se valida aquí extracción UTF-32 dentro de EPUB/DOCX/PDF, todas las codificaciones heredadas ni autodetección sin BOM. La ruta sin BOM requiere encoding explícito; sin ello se mantiene UTF-8 estricto.
- Cobertura lingüística: esta validación técnica no acredita idiomas adicionales de los 30 ni pares adicionales de las 870 direcciones de traducción.


## 2026-11-30 — ING-001A: matriz declarativa de capacidades por formato

**Objetivo:** registrar el soporte real sin atribuir a Área 1 parsers que son propiedad del lector anfitrión o motores todavía inexistentes.

**Archivos:** `src/format-capability-matrix.ts`, `src/index.ts`, `tests/format-capability-matrix.test.mjs`, `docs/FORMAT_CAPABILITY_MATRIX.md`, backlog, inventario maestro, plan y estado.

**Decisiones de modelado:** separar TXT/Markdown con lector binario propio de EPUB/DOCX/PDF digital con adaptadores de salida del lector anfitrión; mantener PDF digital y PDF escaneado/OCR como entradas distintas; registrar imagen raster independiente como no implementada aunque exista validación PNG en la ruta PDF; no tratar un ZIP genérico como prueba de EPUB/DOCX/ODT; MIME/extensión no sustituyen inspección binaria; límites asociados a su módulo propietario; búsquedas por ID exacto sin fallback automático.

**Salida:** matriz 1.0.0, diez formatos, profundamente congelada y serializable. Los no implementados no exponen módulos, pruebas ni límites ficticios. No se añade parser, detector ni dependencia runtime.

**Pruebas:** 35 tests para IDs, unicidad, freeze, determinismo, ownership, codificaciones, preservación, límites, parcialidad OCR, historias auxiliares DOCX, formatos no implementados y consistencia de referencias. Typecheck/build/suite/CI se ejecutaron y aprobaron en CI #46521736920, sobre commit `12454c40`: Área 1 745/745; Área 2 587/587; Área 3 1036/1036; integración 21/21; fallos 0.

**Límite:** ING-001A completa la matriz declarativa, no la detección binaria ING-002 ni la extracción fiel de todos los formatos. EPUB/DOCX/PDF productivos siguen dependiendo de la salida del lector propietario.


### Corrección CI ING-001A — sintaxis del test

La primera ejecución CI (#46521014049) aprobó typecheck/build y las suites de las áreas 2 y 3 e integración; Área 1 quedó 710/711 porque Node no pudo cargar `format-capability-matrix.test.mjs`: un literal de expresión regular usaba barras sin escapar en `imágenes/CSS/fuentes`. Se reemplaza por comparación literal con `String.includes`. Ninguna aserción de la matriz llegó a fallar; la suite nueva no se ejecutó en ese intento. Repetir CI sobre el nuevo commit.


### Segunda corrección de carga de tests ING-001A — 2026-11-30

La CI #46521263274 detectó expresiones regulares adicionales mal formadas por frases con barras (Motor/modelos OCR, PNG/JPEG/TIFF e Identidad/revisión). Se reemplazan las tres por comparaciones literales String.includes. La primera corrección solo eliminó un literal y dejó otras regex similares; se realiza ahora un barrido de todas las expresiones con barras del archivo. Build y typecheck habían pasado; la suite de Área 1 no pudo importar el archivo de tests. Revalidación completa pendiente.


### Ajuste semántico de aserciones ING-001A — 2026-11-30

La CI #46521507984 ejecutó la matriz: 35 escenarios incluidos dentro de 745 pruebas de Área 1; 743 pasaron y 2 no coincidieron por capitalización literal ("No existe" frente a "no existe"; "Idioma" frente a "idioma"). Se ajustan las dos aserciones para comparar sin distinguir mayúsculas, preservando la redacción del catálogo. No se cambia la salida pública ni la lógica. Nueva CI pendiente.


## Validación técnica ING-001A — CI #46521736920

- **Commit funcional validado:** `12454c404bbd261f179cf080691e9983507faa6d`.
- **Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46521736920 — SUCCESS.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 745/745 (incluye 35 pruebas de la matriz); Área 2 587/587; Área 3 1036/1036; integración real 21/21. Fallos: 0.
- **Cierre:** ING-001A VALIDADA para el inventario declarativo, sus contratos públicos, ownership, límites y estado de madurez.
- **Alcance no promovido:** ING-001 completa sigue PARCIAL; la matriz no inspecciona archivos ni implementa firmas/MIME, parsing de EPUB/DOCX/PDF ni OCR independiente. Esas capacidades requieren ING-002 y sus propios lectores/productores.


## 2026-11-30 — ING-002A: sonda de prevalidación binaria

**Objetivo:** crear una frontera inicial de validación de archivos, sin abrir rutas ni duplicar lectores anfitriones.

**Archivos:** `src/format-preflight.ts`, exports en `src/index.ts`, `tests/format-preflight.test.mjs` (68 pruebas), `docs/FORMAT_PREFLIGHT.md`, backlog, inventario, plan y estado.

**Decisiones:** extensión, MIME y firma se conservan como señales separadas. PDF se reconoce solo como PDF candidato, no se clasifica como digital/escaneado. ZIP es firma de contenedor genérico; nunca se interpreta como EPUB/DOCX/ODT confirmado y no se descomprime. Los tipos de texto no tienen magic signature fiable; el BOM solo orienta encoding. MIME desconocido produce warning y no reemplaza evidencia binaria. Una firma exacta que contradice extensión/MIME se rechaza.

**Seguridad/límites:** nombres son hojas sin rutas ni controles; máximo global 64 MiB, contenedores/PDF 20 MB, PDF header scan acotado a 1024 bytes; `maxBytes` solo reduce. El informe no contiene bytes/texto y declara `not-inspected` para cifrado, paths ZIP, expansión y estructuras internas. No se calcula hash ni se valida CRC/ratio de expansión.

**Siguiente responsabilidad:** lectores propietarios deben validar internamente directorio central, paths/normalización, cifrado, CRC, tamaños comprimido/expandido, profundidad, XML/OOXML, objetos/streams PDF, y límites antes de materializar recursos.

**Validación:** módulo y 68 pruebas preparados; typecheck/build/tests/CI del snapshot aún pendientes. No elevar ING-002A hasta resultado verde.


### Corrección de sintaxis ING-002A — 2026-11-30

La primera CI (#46524735943) detuvo typecheck en `src/format-preflight.ts:445`: faltaba el paréntesis final de una expresión booleana agrupada de conflicto MIME/firma. Se añade el cierre que faltaba; no cambia la política ni las condiciones de rechazo. Repetir CI sobre el commit corregido.


### Corrección de contratos TypeScript ING-002A — 2026-11-30

La CI #46524887910 aprobó instalación pero el typecheck detectó: (1) el tipo `FormatPreflightCheck` no incluía el estado `not-found` que ya producía el reporte; (2) los informes convertían `RecordValue` a `FormatPreflightInput` mediante casts directos incompatibles. Se incorpora `not-found` a la unión y se construye una entrada `FormatPreflightInput` explícita después de validar fileName, bytes, MIME y maxBytes; todos los informes usan ese objeto tipado. No se aflojan tipos ni se cambia la lógica de decisión.


### Ajuste de semántica MIME y límites ING-002A — 2026-11-30

La CI #46525060505 ejecutó 813 pruebas de Área 1 (809 pasaron, 4 fallaron), y todas las pruebas de áreas 2/3 e integración pasaron. Se detectó una regla MIME redundante que rechazaba `text/plain` para Markdown aunque la ficha de extensión lo admite; se elimina la segunda intersección genérica porque la compatibilidad de extensión ya se comprueba contra su lista MIME propia. Se alinean las expectativas entre `generic` (application/octet-stream para PDF) y `generic-container` (application/zip para EPUB), y se corrige un fixture que fijaba `maxBytes: 1` pero esperaba el límite por defecto. La configuración de caller continúa pudiendo reducir el presupuesto.


### Cierre técnico ING-002A — 2026-11-30

Se corrigieron durante la validación: el cierre sintáctico de la expresión MIME/firma, la unión TypeScript de checks (`not-found`), la construcción tipada de la entrada validada, la compatibilidad declarada de `text/plain` con Markdown, la distinción MIME `generic`/ `generic-container` y un fixture de límite que no debía reducir `maxBytes`. La prueba adversarial cubre ahora los casos coherentes y contradictorios sin relajar el presupuesto.

**Validación final:** CI #46525379322, commit funcional `30bd9570ce6f4c6b0291bdc81ec5603ff6c3db90`, SUCCESS. Typecheck/build 1/2/3 aprobados; Área 1 813/813, Área 2 604/604, Área 3 1036/1036, integración real 21/21; fallos 0.


## Validación técnica ING-002A — CI #46525379322

- **Commit funcional validado:** `30bd9570ce6f4c6b0291bdc81ec5603ff6c3db90`.
- **Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46525379322 — SUCCESS.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 813/813; Área 2 604/604; Área 3 1036/1036; integración real 21/21. Fallos: 0.
- **Cierre:** ING-002A VALIDADA TÉCNICAMENTE para prevalidación superficial de firma/MIME/extensión, contradicciones, truncamiento relevante, nombres/entrada y límites.
- **Alcance que sigue parcial:** ING-002 general no se declara completa. Cifrado, ZIP bombs, traversal interno, CRC, relaciones de expansión, XML/OOXML, estructura PDF y extracción segura permanecen delegados al parser/lector propietario.


## 2026-11-30 — LNG-001B: validador BCP 47 contra snapshot local IANA

**Objetivo:** complementar el parser sintáctico LNG-001 1.1.0 con validación de subtags registrados y restricciones Prefix. Una etiqueta bien formada no se confunde con una etiqueta registrada.

**Auditoría y decisiones:** se conserva parseLanguageTag como único parser RFC 5646; el registro IANA se suministra como texto al paquete, sin red, descarga ni dependencia nueva; el parser preserva campos desconocidos, repeticiones permitidas y continuaciones por espacio; rechaza campos únicos duplicados y claves repetidas por tipo. Extlang y variant verifican Prefix contra la secuencia previa completa. Deprecated/Preferred-Value se devuelve como diagnóstico y alternativa explícita. Las extensiones se marcan partial; private-use solo se valida por gramática. Se calcula SHA-256 del texto ASCII y se conserva File-Date; autenticidad/actualidad siguen siendo responsabilidad del anfitrión.

**Archivos:** src/language-subtag-registry.ts, src/index.ts, tests/language-subtag-registry.test.mjs, docs/LANGUAGE_SUBTAG_REGISTRY.md, docs/LANGUAGE_CATALOG.md, backlog, inventario, plan, estado y esta bitácora.

**Pruebas añadidas:** LF/CRLF; contadores y digest; campos/continuaciones; duplicados y campos malformados; fechas/ASCII/límites; membership de language/script/region; extlang/variant Prefix; deprecated y grandfathered; extension/private-use; registry falsificado e inmutabilidad. Los resultados reales de typecheck/build/tests/CI se añadirán después de ejecutar el snapshot publicado.

**Estado al registrar:** implementación incorporada; validación aún pendiente. No se declara LNG-001B validada ni se promueve soporte lingüístico en la matriz de los 30 idiomas.


### Corrección de test LNG-001B — 2026-11-30

La CI #46527618876 aprobó typecheck/build en las tres áreas, 604/604 pruebas del Área 2, 1046/1046 del Área 3 y 21/21 pruebas de integración; Área 1 obtuvo 829/830. El único fallo se debió a una expectativa incorrecta: hepburn existe en el registro de fixture, así que en-hepburn debe producir variant-prefix-mismatch y no unregistered-variant. Se cambia el test de ausencia a en-unknown, manteniendo una aserción separada para el Prefix incorrecto. La lógica de producción no se modifica. Revalidación completa pendiente.


## Validación técnica LNG-001B — 2026-11-30

La segunda ejecución de CI quedó verde después de corregir una expectativa de test; la lógica productiva no cambió en esa corrección. Workflow [#46527863972](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46527863972), commit validado `cfd3448bf0595ba6f541b9cca1950bbb2aa5f118`: typecheck/build de áreas 1, 2 y 3 aprobados; Área 1 830/830, Área 2 604/604, Área 3 1046/1046 e integración real 21/21; cero fallos. La suite nueva aporta 17 escenarios focalizados. LNG-001B queda **VALIDADA TÉCNICAMENTE EN CI** para su alcance documentado.

**Alcance no promovido:** fixtures sintéticos no son conformidad completa sobre un snapshot oficial; origen y actualización del registro los controla el anfitrión. Las extensiones necesitan sus registros/procedimientos específicos, private-use queda opaco, Preferred-Value no se aplica automáticamente y el validador no detecta el idioma del manuscrito ni acredita cobertura de los 30 idiomas/870 direcciones.


## Auditoría normativa adicional de LNG-001B — 2026-11-30

Tras la primera CI verde se cotejó explícitamente RFC 5646 §3.1.8 y §3.1.9 con RFC 4647 §3.3.2. El primer validador había usado igualdad exacta para Prefix, aunque el estándar pide Extended Filtering y permite subtags intermedios (p. ej. `sl-IT-rozaj` para Prefix `sl`). También exigía Prefix a todas las variantes, aunque el estándar permite variantes sin Prefix como `fonipa`; los registros extlang sí requieren exactamente uno. Se ajusta Suppress-Script para admitir records `language` y `extlang`. La suite añade cobertura para `de-Latn-CH-1901`, `de-DE-1901`, variante sin Prefix y Prefix duplicado en extlang. El resultado CI #46527863972 sigue siendo un antecedente válido solo para el snapshot anterior; la nueva revisión permanece pendiente de CI.


## Cierre LNG-001B y corrección normativa final — 2026-11-30

Se culminó la revisión de conformidad de la validación BCP 47. Además de comprobar membership en el snapshot local, la implementación ahora aplica Extended Filtering para los campos Prefix, permite variantes sin Prefix, exige exactamente un Prefix por extlang y admite Suppress-Script únicamente en records language/extlang. Los mismatches de Prefix se devuelven como advertencias de recomendación, no como invalidación automática: el texto de RFC 5646 §3.1.8 utiliza SHOULD. Esto mantiene separadas la validez sintáctica/registral y las recomendaciones de composición.

**Pruebas de borde añadidas/ajustadas:** subtags intermedios en Prefix (por ejemplo, Prefix `de-CH` en `de-Latn-CH-1901`), variante sin Prefix (`fonipa`), Prefix extlang duplicado y Suppress-Script en extlang. También se corrigió el fixture de test para introducir realmente un segundo Prefix antes de Suppress-Script; el test no modificó datos productivos.

**CI final:** [workflow #46529314792](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46529314792), SUCCESS sobre `d858e9682e90b6ac40fe12d595c0813a459bc68f`: typecheck/build 1/2/3, Área 1 830/830, Área 2 621/621, Área 3 1046/1046 e integración 21/21; fallos 0. El benchmark existente de streaming de Área 1 terminó en cuatro escenarios; no se presenta como benchmark de LNG-001B.

**Alcance no promovido:** no se incorpora una copia completa del registro IANA al repositorio, no se autentica/actualiza el snapshot ni se valida cada campo/cross-reference del registro, no se aplican Preferred-Value, no se procesan semánticas de extensiones y no se certifica detección de idioma, soporte de lectura/traducción de 30 idiomas ni las 870 direcciones.


## 2026-11-30 — Implementación inicial LNG-001C

Se añade la validación semántica diferida de metadatos del IANA Language Subtag Registry. La API opera sobre la instancia inmutable ya indexada; resuelve Macrolanguage, Suppress-Script, Preferred-Value y los componentes de Prefix contra el snapshot completo, por lo que las referencias adelantadas son válidas. Verifica Added/Changed/Deprecated, Scope, cardinalidad extlang Prefix/Preferred-Value, tipos de Preferred-Value y reglas de descripciones. Los campos futuros desconocidos se conservan sin rechazo. Suite nueva en language-subtag-registry-metadata.test.mjs. Estado de CI aún pendiente.


## Cierre LNG-001C — 2026-11-30

La validación semántica de metadatos y referencias del IANA Language Subtag Registry quedó **VALIDADA TÉCNICAMENTE EN CI**. Workflow [#46536089437](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536089437), commit `a256a3e864218b87b1ddfc848c5ecff25dda5a8f`: typecheck/build de las tres áreas; Área 1 842/842, Área 2 635/635, Área 3 1054/1054 e integración cruzada 21/21; cero fallos. Se agregaron 10 grupos de tests de metadatos para referencias adelantadas, Scope, Macrolanguage, Suppress-Script, Preferred-Value, fechas, Prefix, descripción duplicada, campos futuros y snapshots falsificados. Dos correcciones de expectativas del fixture quedaron resueltas antes de esta CI verde.

La validación está demostrada en fixtures sintéticos, no en el registro oficial completo. Permanece pendiente obtener e identificar un snapshot oficial reproducible con hash/procedencia verificados, ejecutar una auditoría exhaustiva y producir un reporte de excepciones. El benchmark incluido en CI es el del lector streaming, no uno del parser IANA.


## 2026-11-30 — Implementación inicial LNG-001D

Se añade la verificación de snapshot contra un trust anchor externo (URL canónica, File-Date, SHA-256 y recordCount). El verificador reutiliza parser LNG-001B y metadata validator LNG-001C, y distingue coincidencia exacta, diferencia de pin y rechazo de estructura/metadatos. No descarga ni autentica por sí mismo el ancla; el host debe suministrarla desde configuración firmada o canal autenticado. Se añaden 8 grupos de tests independientes.


## Cierre LNG-001D — 2026-11-30

La verificación de snapshots IANA contra ancla externa quedó **VALIDADA TÉCNICAMENTE EN CI**. Workflow [#46536733800](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536733800), commit `47b2f916034e98ea72d21e7eb63bfe27b05214ed`: typecheck/build 1/2/3; Área 1 850/850, Área 2 635/635, Área 3 1054/1054; integración real 21/21; cero fallos. Ocho grupos nuevos cubren ancla coincidente, bytes alterados, File-Date/count diferentes, origen, formato del ancla, parseo fallido y metadata inválida. La API no descarga ni escribe y no atribuye autenticidad al hash del propio texto: el host debe suministrar un ancla autenticada. Sigue pendiente fijar el manifest oficial de una versión y validar en modo auditoría el archivo IANA completo.


## 2026-11-30 — Corrección de Extended Language Range

La gramática de `Preferred-Value` para registros `grandfathered` y `redundant` estaba exigiendo al menos dos caracteres después de cada guion. RFC 4647 §2.2 establece 1–8 alfanuméricos y wildcard; se amplía la expresión y se añade una prueba sintética de `Tag: en-u-ca` / `Preferred-Value: en-u-ca`. La CI de esta corrección queda pendiente.


## 2026-11-30 — Revalidación RFC 4647 §2.2

La revisión de la ABNF de Extended Language Range mostró que los componentes posteriores al primer subtag pueden ser de 1 a 8 caracteres alfanuméricos; el regex de Preferred-Value exigía dos como mínimo. Se amplió a 1–8 y se añadió una prueba con una etiqueta redundante `en-u-ca`, que contiene el singleton `u`. CI [#46538259738](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46538259738) SUCCESS en `e58ae9a9e28b129ad13c8494921b6d0f4f670aca`: typecheck/build 1/2/3; 851/851, 638/638, 1058/1058; integración 21/21; cero fallos.


## 2026-11-30 — CLI local de auditoría IANA

Se crea una herramienta Node ESM basada solo en APIs nativas. El comando consume dos archivos locales (snapshot y trust anchor JSON), ejecuta verificación LNG-001D y genera informe estructurado; no descarga ni actualiza, no incorpora dependencias de terceros, valida UTF-8 estricto y evita sobrescribir snapshot/manifiesto/informe existente. Códigos de salida diferenciados y pruebas de integración CLI. La autenticidad del ancla continúa siendo responsabilidad del host.


## Cierre LNG-001E — 2026-11-30

El CLI local de auditoría IANA quedó **VALIDADO TÉCNICAMENTE EN CI**. Workflow [#46539262907](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46539262907), commit `7c475508dda4f40d777de2785d6b0953f3f69116`: typecheck/build 1/2/3, Área 1 856/856, Área 2 638/638, Área 3 1061/1061, integración 21/21; cero fallos. La suite CLI incluye cinco escenarios: coincidencia/informe, discrepancia, JSON inválido/entrada ausente, UTF-8 inválido/no sobrescritura y ayuda/uso. La herramienta consume archivos locales y no hace red; no verifica firmas del manifiesto. El host debe autenticar el trust anchor. Queda pendiente auditar el snapshot oficial completo con un ancla autenticada.


## LNG-001F — auditoría íntegra del snapshot IANA 2026-11-18

Se añade un fixture completo congelado del Language Subtag Registry y una prueba offline que ejecuta el CLI real. La prueba exige coincidencia de File-Date, SHA-256 UTF-8, tamaño binario, total de registros, desglose de siete tipos, conteos Scope y cero incidencias de validación semántica. Los datos IANA se usan bajo CC0 1.0; el fixture no incorpora código ni dependencias de terceros y no forma parte del runtime.

**Procedencia:** el texto se materializó desde una copia espejo inmutable que declara origen IANA sin modificaciones; se contrastaron cabecera, registros de control y cierre contra el endpoint canónico en vivo. Esta corroboración no equivale a una firma digital ni autentica criptográficamente la adquisición. El pin versionado es un ancla de conformidad del test, no un manifiesto autenticado de producción.

**Archivos:** `fixtures/iana/2026-11-18/language-subtag-registry.txt`, `trust-anchor.json`, `SOURCE.md`, `tests/language-subtag-registry-official-snapshot.test.mjs`; el informe de la CLI incorpora `recordTypeCounts`.

**Cobertura esperada:** 9.298 registros — language 8.276, extlang 258, script 225, region 305, variant 141, grandfathered 26, redundant 67. Scope: individual 8.349, macrolanguage 63, collection 117, special 4, private-use 1. Bytes UTF-8: 732.254. SHA-256: `8ac4e58567593c96e9e6d66e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b`.

**Estado inicial:** IMPLEMENTADA_SIN_VALIDAR. La CI debe demostrar parseo y validación de todos los registros antes de promover LNG-001F.


## LNG-001F — clasificación explícita de advertencias del snapshot oficial

La primera auditoría completa permitió parsear los 9.298 registros, pero el validador detectó colisiones históricas de `Description`. La revisión de RFC 5646 §§3.1.5–3.1.6 distingue las colisiones de alias con sustitución de los registros deprecated que declaran expresamente que no tienen `Preferred-Value`: estos últimos no tienen mapeo de reemplazo y el motor no debe inventarlo. Además, las designaciones `AA`, `ZZ`, `QM..QZ` y `XA..XZ` comparten intencionalmente la descripción `Private use`, al estar reservadas para uso privado como regiones.

La API separa ahora:
- `valid`: cero errores y cero advertencias.
- `valid-with-warnings`: cero errores; todas las excepciones permanecen listadas y tipificadas.
- `invalid`: al menos un error estructural o de metadatos.

El informe conserva `issueCount` e incorpora `errorCount` y `warningCount`. El verificador de snapshot puede devolver `matched` si la huella/fecha/recuento coinciden y el validador queda en `valid` o `valid-with-warnings`; nunca acepta `invalid`.

**Advertencias conocidas en File-Date 2026-11-18:** 23 registros de idioma deprecated sin `Preferred-Value` que comparten descripción con el código vigente (agp, baz, bjq, daf, djl, duj, gji, kpp, kxu, lno, nbf, nlr, rmr, sap, sdm, sul, wgw, wiw, wit, wya, yen, yiy, zua); y cuatro designaciones regionales de uso privado (AA, ZZ, QM..QZ, XA..XZ). Total esperado: 27 advertencias, cero errores. No se generan sustituciones automáticas para los 23 idiomas sin Preferred-Value. Las colisiones con dos códigos activos o con Preferred-Value incompatibles siguen siendo errores.

**Pruebas:** se incorporan escenarios sintéticos para la advertencia por ausencia explícita de reemplazo, las cuatro regiones privadas y una colisión real de Preferred-Value que continúa siendo error. La prueba del snapshot completo exige 9.298 registros, las siete categorías, conteos Scope, 23+4 advertencias y cero errores. Typecheck/build y CI integrada del snapshot actualizado: pendientes hasta el resultado del commit más reciente.

**Interpretación:** `valid-with-warnings` no equivale a afirmar conformidad normativa perfecta de cada dato editorial del registro. Significa que la estructura y las reglas bloqueantes implementadas pasan, mientras las excepciones del origen permanecen visibles, reproducibles y sin canonización inventada.

## Cierre LNG-001F — snapshot IANA completo auditado en CI

**Estado:** VALIDADA TÉCNICAMENTE EN CI para el snapshot fijado 2026-11-18.

**Commit de test:** c92b741cb63deab47d4570d15b5fb8a6803b29ed.
**Workflow:** [#46542746088](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46542746088) — SUCCESS, sobre el snapshot documental 37e8043e837e015f13931cdabf2a294d985e85ee.

- Typecheck/build de áreas 1, 2 y 3: aprobados.
- Área 1: 861/861; Área 2: 656/656; Área 3: 1075/1075.
- Integración real: 21/21; fallos: 0.
- El CLI se ejecutó sobre el fixture íntegro y confirmó File-Date 2026-11-18, SHA-256 8ac4e58567593c96e9e6d66e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b, 732.254 bytes UTF-8 y 9.298 registros.
- La auditoría de metadatos registró 0 errores y 27 advertencias: 23 registros de idioma deprecated sin Preferred-Value (no hay sustitución automática) y cuatro designaciones regionales reservadas para uso privado. Estado valid-with-warnings, verificación matched y contadores errorCount/warningCount en la CLI. Las colisiones de Preferred-Value incompatibles siguen siendo errores.
- Se añadieron regresiones para Preferred-Value de tipo variant (heploc -> alalc97), deprecated sin reemplazo, regiones privadas y colisiones incompatibles.

**Límite de confianza:** el test prueba igualdad con el pin del fixture; no autentica por firma la adquisición del snapshot ni convierte ese pin en trust anchor de producción. El host deberá obtener el snapshot por HTTPS con TLS validado y proteger su manifiesto mediante firma/configuración confiable. La validación no promueve detector de idioma, segmentadores específicos ni cobertura operativa de los 30 idiomas/870 direcciones.


## 2026-12-01 — Prioridad maestra: obtener los datos de los 30 idiomas antes de interpretarlos

- **Instrucción del usuario:** concentrar el trabajo primero en terminar la obtención de datos de los 30 idiomas y, después de garantizar esa adquisición, pasar a interpretar correctamente la información de los 30. La lista oficial se conserva en el mismo orden y con las denominaciones entregadas por el usuario.
- **Decisión de planificación:** crear un gate global G-DATA-30. No se empieza a priorizar la interpretación mientras cualquiera de los 30 paquetes de datos siga incompleto. La secuencia se divide en LNG-011A (fuentes/licencias/brechas), LNG-011B (adquisición local, checksums y normalización), LNG-011C (corpus/gold autorizados y revisados) y LNG-011D (auditoría global).
- **Auditoría del estado previo:** existen 30 códigos BCP 47 y perfiles metadata-only; los recursos lingüísticos reales completos acreditados son 0/30. El manifiesto de corpus y su suite usan fixtures sintéticos y todavía no acreditan corpus real. `Intl.Segmenter` depende de ICU/CLDR y no representa un paquete de datos propio.
- **Documentos:** `INSTRUCCIONES_IA.md`, `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`, `docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md`, `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`, plan, estado, inventario y backlog. Se define el orden para el siguiente arranque.
- **Alcance de esta tanda:** documentación y gobierno de prioridades solamente. No se declara que se haya adquirido ningún recurso lingüístico ni que exista cobertura operativa en un idioma.
- **Próximo paso obligatorio:** LNG-011A, inventariar fuentes autorizadas y brechas para los 30 idiomas; continuar con adquisición de datos y no saltar a LNG-012.

 
## 2026-11-30 — LNG-011A reconocimiento inicial de fuentes

- **Objetivo:** identificar fuentes reales candidatas para completar los recursos de los 30 idiomas antes de priorizar la interpretación lingüística.
- **Hallazgo:** UD 2.19 lista treebanks para los 30 códigos base; los treebanks son repositorios independientes y las licencias son heterogéneas. Algunas son NC y la licencia de la anotación puede no cubrir el texto fuente.
- **Otras fuentes candidatas:** CLDR 49 para convenciones de locale; OMW para redes léxico-semánticas; OPUS-100 para datos paralelos ingles-céntricos; Common Voice como recurso suplementario de voz/transcripción, nunca como corpus literario.
- **Archivos:** se crea `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`; se actualiza `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md` e instrucciones de arranque para exigir la revisión de fuentes.
- **Límite:** reconocimiento web/documental solamente. No se descargaron archivos de datos, no se ha aprobado ninguna licencia de uso del proyecto, no se ha calculado ningún checksum de paquete local. Paquetes completos siguen 0/30 y G-DATA-30 bloqueada.
- **Próximo paso:** LNG-011A.2, inspeccionar `README`/`LICENSE`/fuente textual/splits/tamaño/variantes de cada treebank concreto; solo los autorizados avanzan a LNG-011B.


## 2026-11-30 — Consolidación de documentación y continuidad de Área 1

- **Objetivo:** hacer que todo el trabajo de la carpeta sea localizable y retomable sin depender del contexto de una conversación.
- **Documento nuevo:** `GUIA_MAESTRA_DOCUMENTACION.md`, con orden obligatorio de lectura, fuentes de verdad, estado por fase LNG-011A–D, familias de datos, límites de las fuentes candidatas, mapa de módulos/tests/scripts, validaciones, contratos y próximo procedimiento.
- **Documentos operativos enlazados:** se actualiza `INSTRUCCIONES_IA.md`, `ESTADO_Y_PROGRESO.md` y `PLAN_DE_TRABAJO.md`; la prioridad maestra ya conserva el detalle de requisitos y lista oficial de idiomas.
- **Estado confirmado:** UD 2.19 presenta candidatos para 30/30, pero ninguno se considera aprobado ni adquirido. Recursos con derechos definitivos aprobados: 0 acreditados; paquetes completos locales: 0/30; corpus reales gold incorporados: 0 acreditados. G-DATA-30 continúa bloqueado y LNG-012 no se inicia.
- **Alcance real de esta tanda:** consolidación documental y referencias cruzadas solamente. No se descargaron datos, no se modificó código TypeScript, no se alteró el contrato compartido y no se ejecutó una nueva CI de código como parte de esta actualización.
- **Próximo paso:** LNG-011A.2, auditar repositorio por repositorio los treebanks/datasets candidatos, con licencia de anotación y derechos del texto fuente separados. Registrar decisión y evidencia por recurso antes de adquirirlo.


## 2026-11-30 — CI tras la guía maestra: Área 1 compila; bloqueo en Área 2

- **Workflow:** [Cross-area contract integration #46545528804](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46545528804).
- **Commit evaluado:** `15710194ee99737c9c39f3aff22164d935784264` (adición de la guía maestra).
- **Resultado global:** `failure` en el paso de typecheck/build de las áreas; las suites y la integración cruzada quedaron omitidas.
- **Área 1:** el log muestra que `npm run typecheck --prefix 1` y `npm run build --prefix 1` terminaron correctamente.
- **Área 2:** inmediatamente después falló `npm run typecheck --prefix 2` por TS2322 en `src/narrative-graph-envelope.ts(717,5)`: un array `readonly JsonValue[]` no puede asignarse al tipo mutable `JsonValue[]`.
- **Atribución:** el error corresponde al paso de compilación de Área 2; no modificar archivos de `2/` desde esta carpeta. No se considera validación global aprobada ni se infiere el resultado de las pruebas de Área 1, que fueron omitidas.
- **Seguimiento:** consultar la última ejecución de CI del HEAD actual de `main` antes de afirmar que el bloqueo está abierto o corregido.


## 2026-11-30 — LNG-011A.2 revisión de metadata y licencias por treebank

- **Objetivo:** pasar de una lista de posibles fuentes a recursos concretos por idioma, con licencia y procedencia identificables.
- **Trabajo:** se consultaron README/LICENSE del tag r2.19 de UD para candidatos en los 30 idiomas; se fijaron hashes de documentación metadata; se comprobaron variantes, género y límites conocidos. Se eligió LassySmall como candidato neerlandés limitado a Wikipedia, Thai-PUD en lugar de Thai-TDT como muestra mayor de news/wiki, Turkish-PUD en lugar de solo grammar examples y Norwegian Bokmål/Nynorsk como dos variantes separadas. Para chino se registran simplificado GSDSimp y PUD como complemento aún pendiente de script.
- **Hallazgos:** licencias por treebank distintas; algunas alternativas son NC. La licencia de anotaciones no siempre cubre texto fuente. AnCora presenta discrepancia de metadata/licencia heredada. PUD es muestra de 1.000 segmentos y usualmente solo test; no es entrenamiento ni corpus amplio. Bengali/Tamil/Thai/Greek/Turkish tienen candidatos insuficientes o de género limitado. Urdu requiere ruta adicional: ALIF preview BY-SA (5k train), Maḵẖzan 6.26M words sin redistribución de texto bruto, UD-Urdu NC-SA.
- **Archivos:** docs/AUDITORIA_LICENCIAS_UD_30_IDIOMAS.md y enlaces en inventario/prioridad/instrucciones.
- **Límite:** no se descargó ningún archivo de datos; los hashes son de README/LICENSE. No se aprobaron derechos de los textos fuente ni compatibilidad final de BY-SA. 0/30 completos.
- **Próximo paso:** LNG-011A.3, resolver regla de terceros, derechos del texto fuente y licencia para uso/distribución; luego LNG-011B solo con recursos aprobados.


## 2026-11-30 — PROPIO-01 y adquisición CLDR 49 como referencia aislada

- **Instrucción del propietario:** el Motor Literario completo debe ser desarrollo propio. No adoptar ni ejecutar programas, paquetes, bibliotecas, frameworks, SDK, motores, modelos preentrenados, APIs o servicios de terceros para capacidades del producto. La política PROPIO-01 se replica en `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`; la auditoría inicial del paquete de Área 1 queda en `docs/AUDITORIA_DESARROLLO_PROPIO_AREA_1.md`.
- **Separación de datos y software:** los datos externos no son programas, pero tampoco son propiedad intelectual del proyecto. Solo se guardan como referencia/evaluación aislada y no se cargan en runtime. Los recursos funcionales/corpus deben crearse, encargarse o recopilarse con derechos otorgados al proyecto.
- **Datos CLDR de referencia:** se adquirieron 30 archivos `common/main/{code}.xml`, `root.xml` y el LICENSE completo de Unicode CLDR 49; fuente fijada al commit `96e54b273d2da4ec6fbad350ba19ff23fa24a588`. Total 32 archivos y 18.905.899 bytes. Los 30 XML incluyen identidad de idioma y SPDX Unicode-3.0; se registran bytes y SHA-256 en `data/reference/cldr/49/MANIFEST.json`.
- **Herramienta propia:** `scripts/acquire-cldr-reference-data.mjs`, sin dependencias npm, usa solo built-ins de Node para descargar desde el commit fijado, comprobar identidad, licencia, tamaño y SHA-256, y escribir/verificar la copia local.
- **Límite importante:** el snapshot CLDR es externo, de referencia/evaluación y no forma parte del runtime ni equivale a lexicones, corpus literarios, paradigmas morfológicos, sintaxis anotada, gold o cobertura de variantes. No se declara como recurso creado por el proyecto.
- **Estado global:** CLDR locale data 30/30 como referencia; paquetes lingüísticos completos propios 0/30; corpus gold propios 0; G-DATA-30 bloqueada; LNG-012 bloqueada.
- **Próximo paso:** auditoría de cumplimiento OWN-01-01 y diseño/implementación de recursos/corpus propios y pipeline de adquisición legal por idioma/variante. No iniciar interpretación.


## 2026-11-30 — Primera CI de CLDR 49: corrección de SHA-256 del fallback root

- **Workflow:** [Cross-area contract integration #46548109996](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46548109996), commit `ecf7183ee44bda41f474186a84bab4288b687cc9`.
- **Build/typecheck:** las tres áreas aprobaron.
- **Área 1:** 864/866 pruebas aprobadas. Fallaron únicamente dos comprobaciones del mismo archivo `common/main/root.xml`: el digest SHA-256 del manifiesto no coincidía con el digest calculado por Node.js al verificar la copia local.
- **Detalle:** manifiesto inicial `7447cc014ecf1ce2629f061c62bce6aee3c0ff4de40c25e6669408d3fd971ace`; valor calculado de forma independiente por Node `7447cc014ec93a1425a2ab51e3d2b5cc48e6865c95350caa0fca36cbebcc93e6`. Los 30 archivos de locale base aprobaron tamaño, identidad XML, aviso SPDX y SHA-256.
- **Otras suites:** Área 2 666/666; integración cruzada 21/21 en el job. El resultado global fue `failure` por las dos pruebas del recurso root.
- **Corrección:** se sustituye únicamente el digest de `root.xml` en `data/reference/cldr/49/MANIFEST.json`; no se alteran los bytes del XML ni los 30 checksums de idioma. La suite se repite en el siguiente commit.


## 2026-11-30 — CI de corrección del snapshot CLDR 49: éxito

- **Workflow:** [Cross-area contract integration #46548448481](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46548448481).
- **Commit evaluado:** `e8f273639fa345c7f543995ffe7717419f56d734` (manifiesto con el SHA-256 corregido de `root.xml`).
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Área 1:** **866/866** pruebas aprobadas. Incluye 30 XML locale con tamaño, identidad, SPDX y SHA-256; fallback root; LICENSE; imports built-in del script; ejecución CLI `--check` sin red.
- **Área 2:** **666/666** pruebas aprobadas.
- **Área 3:** **1085/1085** pruebas aprobadas.
- **Integración real 1→2→3:** **21/21** aprobadas.
- **Resultado:** workflow SUCCESS. La discrepancia del hash root registrada en la primera ejecución quedó corregida. Los 30 SHA-256 de locale no cambiaron.
- **Límite:** esta CI valida la adquisición/verificación de la subcapa CLDR de referencia. No transforma CLDR en recurso propio, no valida corpus gold ni paquetes lingüísticos completos, y no abre G-DATA-30 (continúa 0/30).


## 2026-11-30 — LNG-011B: contrato de paquetes propios y auditor de integridad

- **Código:** se añade `src/language-data-package.ts` y sus exportaciones intencionales en `src/index.ts`.
- **Capacidades:** validación estricta de paquetes propios; solo admite datos escritos por el equipo o encargados con derechos concedidos al proyecto; control de idioma/variante, scripts, familia, ruta segura, formato, byteLength, SHA-256, privacidad y evidencia de derechos.
- **Calidad/corpus:** aprobación exige dos revisores; corpus literario/diálogo/gold requieren mínimo 3 documentos, 2 fuentes independientes, 2 géneros y 1 documento test separado; gold añade referencia de adjudicación.
- **Integridad:** verificación incremental por streaming con límites de bytes/fragmentos; un paquete solo resulta READY_OFFLINE con todas las familias en todas las variantes objetivo, revisión aprobada y todos los digests correctos.
- **Registro:** se preparan 30 manifiestos vacíos y `registry.json`; el recurso vacío se mantiene PENDING y no cuenta como dato adquirido.
- **Auditor:** `scripts/audit-own-language-packages.mjs` informa READY_OFFLINE/PARTIAL/PENDING/BLOCKED. El comando `npm --prefix 1 run audit:own-data` queda conectado en package.json.
- **Pruebas:** `tests/language-data-package.test.mjs` y `tests/own-language-package-registry.test.mjs`.
- **Estado:** datos reales dentro de paquetes propios 0; READY_OFFLINE 0/30; G-DATA-30 BLOQUEADO. CLDR continúa como referencia externa únicamente.
- **Próximo paso:** validar CI del nuevo módulo/auditor; luego comenzar el piloto propio multiescritura y adquisición real con derechos, revisión y gold, ampliando a las 30 lenguas.


## 2026-11-30 — CI de paquetes propios 30 idiomas: Área 1 validada

- **Workflow:** [Cross-area contract integration #46550627567](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550627567).
- **Commit evaluado:** `2d7b8d14cb870ffd7bd9619597f9f862db8394ff`.
- **Typecheck/build:** Áreas 1, 2 y 3 aprobaron.
- **Área 1:** **886/886** pruebas, 0 fallos. Incluye el nuevo validador `language-data-package.ts`, las reglas de origen/titularidad/privacidad/revisión/gold, la integridad SHA-256 por streaming, las 30 plantillas, las variantes contra el catálogo y el auditor local. La prueba `el auditor no confunde las plantillas vacías con datos adquiridos y bloquea G-DATA-30` pasó (caso 726 del runner).
- **Auditor:** la suite prueba que las 30 plantillas vacías se clasifican como PENDING; READY_OFFLINE 0/30; G-DATA-30 permanece BLOQUEADA. Ninguna plantilla cuenta como dato real.
- **Área 2:** **688/689** pruebas; falló una prueba de la política de imports estáticos. El log sitúa el problema en `2/tests/own-development-policy.test.mjs:44`: el escáner extrajo el texto `], key:` de `2/src/verbal-ellipsis-candidates.ts` y lo interpretó como si fuera un módulo externo. No se atribuye ese fallo a Área 1 ni se modifica la carpeta 2 desde aquí.
- **Área 3:** **1115/1115** pruebas, 0 fallos.
- **Integración real 1→2→3:** **21/21** pruebas, 0 fallos.
- **Resultado global:** workflow `failure` únicamente por el test de Área 2; las suites de Área 1/3 y la integración cruzada pasaron.
- **Conclusión de Área 1:** el esquema, sus controles y el auditor local quedan validados por CI en este snapshot. **No** significa que se hayan adquirido recursos lingüísticos reales: recursos propios dentro de los paquetes **0**, paquetes READY_OFFLINE **0/30**, G-DATA-30 **BLOQUEADA**.
- **Próximo trabajo:** mantener la propiedad de esta carpeta y comenzar a incorporar corpus/recursos originales o encargados con derechos del proyecto, por idioma y variante, hasta cumplir familias, revisión doble, gold y hashes. No iniciar LNG-012.


## 2026-11-30 — LNG-011B.2: entrada local segura de recursos propios

**Objetivo:** preparar el paso práctico entre recursos auténticos ya creados/encargados y los 30 paquetes locales, sin descargar datasets de terceros ni inventar corpus.

**Archivos nuevos**
- `1/scripts/stage-own-language-resource.mjs`
- `1/tests/stage-own-language-resource.test.mjs`
- `1/docs/OWN_LANGUAGE_RESOURCE_INTAKE.md`

**Archivos actualizados**
- `1/package.json` — comando `stage:own-data`.
- `1/data/own-language-packs/README.md` — flujo y límite de incorporación.
- `1/docs/OWN_LANGUAGE_DATA_PACKAGE_FORMAT.md` — relación con el formato del paquete.
- `1/GUIA_MAESTRA_DOCUMENTACION.md` — continuidad y próximo paso.
- `1/ESTADO_Y_PROGRESO.md` — estado real, alcance y pruebas.
- `1/PLAN_DE_TRABAJO.md` — tarea LNG-011B.2 y criterio de cierre.
- `1/BITACORA_DE_DESARROLLO.md` — esta entrada.
- `1/docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md` — actualización de continuidad.

**Decisiones**
1. No utilizar CLDR, UD ni otros datasets externos como contenido funcional propio. CLDR permanece aislado como referencia; los treebanks solo son candidatos sujetos a auditoría, no corpus aprobados.
2. El CLI acepta únicamente `project-authored` y `project-commissioned`, exige referencia a derechos del proyecto y no permite sobrescribir IDs/archivos.
3. La copia conserva los bytes originales y calcula SHA-256 durante el streaming. No se aplica normalización antes de guardar.
4. La revisión es `pending` por defecto. Los datos gold requieren dos revisores y adjudicación; los contadores de corpus no se aceptan sin verificación documental/humana.
5. Se mantiene el gate global bloqueado; la herramienta prepara adquisición pero no equivale a adquisición de los 30 idiomas.

**Pruebas incorporadas:** copia exacta de bytes multiescritura y digest, origen externo rechazado, contadores insuficientes, duplicados, lock y gold sin adjudicación. La ejecución/resultado definitivo se anotará al consultar CI del commit.

**Estado al registrar:** no se incorpora ningún corpus real en este cambio; recursos propios dentro de paquetes: 0; plantillas: 30; READY_OFFLINE: 0/30; G-DATA-30: BLOQUEADO; LNG-012: BLOQUEADA por prioridad.

**Siguiente paso:** incorporar archivos propios/encargados con derechos trazables en cada idioma y variante, auditar hashes y cerrar progresivamente las 14 familias por variante.


## 2026-11-30 — LNG-011B.3: contrato JSONL, escrituras y evidencia inter-áreas

**Objetivo:** evitar que los contadores del corpus o una variante declarada sin documentos se consideren adquisición real.

**Archivos nuevos**
- `1/src/language-corpus-jsonl.ts` — JSONL por documento, escrituras, variantes, splits y evidencias derivadas.
- `1/tests/language-corpus-jsonl.test.mjs` — pruebas positivas/negativas multilingües, variantes y evidencia.
- `1/docs/LANGUAGE_CORPUS_JSONL.md` — esquema y mínimos.
- `1/docs/AREA1_AREA3_JSONL_EVIDENCE_BRIDGE.md` — mapeo serializable y límites del puente.

**Archivos actualizados**
- `1/scripts/stage-own-language-resource.mjs` — exige JSONL en familias corpus y deriva metadatos/estadísticas.
- `1/tests/stage-own-language-resource.test.mjs` — staging, integridad, y rechazo de discrepancias.
- `1/src/index.ts` — exportación de `LanguageCorpusJsonlDocumentEvidence`.
- `1/src/language-catalog.ts` y `1/tests/language-catalog.test.mjs` — versión 1.2.0; tags noruegos nb/nn.
- `1/data/own-language-packs/packages/no/manifest.json` — variantes Bokmål/Nynorsk separadas.
- Contrato, guía, estado, plan, bitácora, README y directrices P0 de Área 1.

**Reglas nuevas:** cada variante requiere 3 fuentes en 3 splits, 2 titulares, 2 géneros; una fuente no cruza splits globalmente. El texto debe contener la escritura declarada. El proveedor y titular no se colapsan. No se aceptan traducciones, datos sintéticos ni licencias externas en paquetes funcionales. Gold requiere revisión independiente y adjudicación por documento y del recurso.

**Limitaciones:** evidencia de hash por documento = texto literal UTF-8 contenido en JSONL, no hash de archivo rico PDF/DOCX; no se declara OCR/extracción. La salida metadata gold no reemplaza un DTO por fenómeno/span para métricas de interpretación. Sin corpus auténtico añadido, los contadores globales siguen 0/30 y LNG-012 permanece bloqueada.


## 2026-11-30 — Reconciliación del catálogo de variantes Área 3

Se detectó que Área 3 publicó un snapshot de 93 tags y un helper `assessFullTargetMultilingualCorpusReadiness` que consume ese snapshot. El manifiesto noruego de Área 1 pasó a seis etiquetas, añadiendo `nb`, `nb-NO`, `nn`, `nn-NO`; el total maestro actual es 97. Se documentó la solicitud en `docs/PROPUESTA_RECONCILIACION_VARIANTES_AREA3_97.md`.

Además del recuento, el readiness actual de Área 3 exige igualdad entre el primer subtag y `language`, lo que rechaza los subtags primarios nb/nn aun cuando Área 1 los resuelve como miembros explícitos del paquete no. Solicitud: validar forma BCP 47 y correspondencia exacta tag→paquete desde manifiestos actuales, sin fallback y manteniendo etiquetas originales. No se modificaron carpetas ajenas.

**Estado de datos:** 0/97 variantes aceptadas, 0/30 paquetes completos, G-DATA-30 BLOQUEADA. La modificación de catálogo no incorpora corpus.

## 2026-11-30 — LNG-011B.4: adquisición incremental por variante

**Objetivo:** poder recibir recursos auténticos de una variante a la vez sin disminuir el alcance objetivo completo del idioma/paquete.

**Implementación**
- `scripts/stage-own-language-resource.mjs` exige `--variant-tags` para corpus JSONL.
- Cada lote valida únicamente el subconjunto explícito seleccionado; todos sus tags deben pertenecer al manifiesto maestro y estar completos en el JSONL.
- Las variantes no seleccionadas permanecen como pares familia × variante ausentes. Un recurso nuevo usa otro `resourceId`.
- El manifiesto conserva todos sus tags objetivo; la suma de recursos parciales se evalúa con el validador y auditoría del paquete.
- Se rechazan tags no objetivos y la omisión de `--variant-tags`.

**Pruebas añadidas**
- Dos lotes separados para `es` y `es-MX` dentro del mismo paquete; el conteo de pares pendientes pasa de 27 a 26 sin cerrar el paquete.
- Tag `es-AR` rechazado cuando no está en el manifiesto de la fixture.
- Omisión de `--variant-tags` rechazada.
- La entrada conserva la prueba de bytes, hash, derechos, privacidad y revisión pendiente.

**Límite:** los textos de estas pruebas son fixtures sintéticos y no cuentan como corpus. En esta tanda no se incorporó ningún documento real. El paquete real permanece 0/30 READY_OFFLINE; el alcance sigue en 97 variantes y 0/97 con evidencia aceptada; G-DATA-30 y LNG-012 siguen bloqueadas.

**Validación:** pendiente de CI del commit que incorpora este cambio. No marcar la herramienta validada hasta que typecheck, build, Área 1 y la integración cruzada terminen correctamente.


## 2026-11-30 — reconciliación 97/97 de alcance entre Área 1 y Área 3

Área 3 incorporó `nb`, `nb-NO`, `nn`, `nn-NO` dentro de `no`, elevó el catálogo de 93 a 97 tags y ajustó la validación BCP 47 para aceptar los primarios `nb`/`nn` solo bajo el grupo `no`. Los tests de catálogo comprueban 30 grupos/97 tags. Commit de aplicación: `c9fd566e4cc39d8985c6d2016e3be79208c68b30`. Área 3 Literary Analysis Quality #46562106480 terminó en success; la CI de integración cruzada estaba en curso al registrar la actualización. El catálogo queda reconciliado; la cobertura de documentos sigue 0/97.


## Auditoría 1.1.0 — brechas explícitas

El resultado `audit:own-data` ahora informa cuántos paquetes/variantes/p pares están cubiertos y enumera cada brecha familia × variante. Incluye estado y detalle por variante, recursos en revisión pendiente/rechazados y estados de integridad. Consultar `docs/OWN_LANGUAGE_ACQUISITION_COVERAGE_REPORT.md`. 


## CI confirmada — recepción incremental por variante (2026-12-01)

El commit `054c9a4b8dc5e980f045a45e6a1cf9e711306b28` ejecutó el workflow [Cross-area contract integration #46562278838](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46562278838), que terminó en `success`:
- typecheck/build de Áreas 1, 2 y 3: éxito;
- Área 1: 923/923 tests, 0 fallos, 0 omitidos;
- Área 2: 741/741 tests, 0 fallos, 0 omitidos;
- Área 3: 1135/1135 tests, 0 fallos, 0 omitidos;
- integración real cruzada: 21/21 tests, 0 fallos, 0 omitidos.

Esta CI valida la incorporación incremental de JSONL por variante. No incorpora corpus real ni cambia 0/97 variantes aceptadas. La auditoría granular descrita en LNG-011B.5 queda sujeta a la CI de su propio commit.


## LNG-011B.5 — criterio estricto de auditoría en tres etapas

El auditor diferencia metadata declarada, integridad de bytes y aprobación humana. En cada pareja family×variant produce:
- brecha `missing` cuando no existe recurso declarado;
- brecha `unverified` cuando los archivos no han superado el digest/longitud;
- brecha `unapproved` cuando no hay revisión aprobada para los recursos del par.

**Interpretación correcta:** `declaredFamilyVariantPairCount` no equivale a datos adquiridos. `integrityVerifiedFamilyVariantPairCount` solo confirma bytes; `reviewApprovedFamilyVariantPairCount` aún depende de las referencias de revisión, y ninguna sustituye la evaluación de calidad lingüística y representatividad. `READY_OFFLINE` y G-DATA-30 requieren la combinación completa.


## 2026-12-01 — diagnóstico y corrección de CI del auditor 1.1.0

La ejecución [Cross-area contract integration #46563192965](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46563192965), sobre el commit `c835af608fe7e45797c0fbb65d77a219239118e9`, completó build/typecheck de las tres áreas e integración cruzada 21/21. Área 2 pasó 755/755 y Área 3 1142/1142. Área 1 pasó 922/923: la única falla fue el test de complementos por variante (`en/en`), porque `unverifiedFamilies` y `unapprovedFamilies` omitían los tags sin recurso declarado, mientras sus contadores globales sí los clasificaban como no verificados/no aprobados.

**Corrección:** se calculan `unverifiedFamilies` como todas las familias no verificadas (incluye las no declaradas) y `unapprovedFamilies` como todas las familias sin recursos aprobados (incluye ausencias, recursos pendientes y bloqueos). Así las tres particiones por variante son complementos completos de las 14 familias y coinciden con las listas globales.

**Validación del arreglo:** pendiente de la siguiente ejecución CI. No declarar el auditor 1.1.0 aprobado antes de que pase Área 1 e integración cruzada.


## 2026-12-01 — cierre CI de auditoría 1.1.0 y estado de adquisición

El commit `c835af608fe7e45797c0fbb65d77a219239118e9` introdujo el reporte granular, pero su primera CI (#46563192965) falló en una expectativa por variante: faltaban en `unverifiedFamilies` y `unapprovedFamilies` las familias que aún no estaban declaradas. Se corrigió el complemento de ambas listas y se publicó `240bf791acc2233f651f5bb2d9f7961e507d7a87`.

La CI final [Cross-area contract integration #46563430660](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46563430660) concluyó `success`:
- typecheck/build de Áreas 1, 2 y 3: aprobado;
- Área 1: 923/923, 0 fallos, 0 omitidos;
- Área 2: 755/755, 0 fallos, 0 omitidos;
- Área 3: 1143/1143, 0 fallos, 0 omitidos;
- integración real cruzada: 21/21, 0 fallos, 0 omitidos.

**Verificación de datos:** el diff desde la última recepción incremental no cambió manifiestos ni añadió recursos a `data/own-language-packs/packages/`. El manifiesto noruego mantiene seis tags, pero `resources: []`; el conjunto sigue en 0/30 paquetes completos, 0/97 tags con datos y 0/1358 pares aprobados. No se fingió adquisición. El siguiente trabajo debe validar la existencia y alcance de los expedientes de cesión/derechos antes de aceptar corpus encargados.

## 2026-11-30 — LNG-011B.6: adquisición CLDR regional por contenido, no por presencia nominal

**Objetivo:** ampliar datos de locale reales más allá de los 30 XML base, sin confundir plantillas de identidad con datos regionales y sin promover fuentes externas a recursos propios.

**Pasos ejecutados:**
1. Fijar la fuente al commit CLDR 49 `96e54b273d2da4ec6fbad350ba19ff23fa24a588`.
2. Consultar el árbol Git de `common/main` completo para las 97 etiquetas objetivo. Un primer listado REST limitado a 1.000 entradas se descartó porque devolvía páginas repetidas; el análisis final usa los árboles Git `root → common → main`.
3. Clasificar los 97 tags: 59 XML con contenido, 34 archivos de identidad solamente y 4 etiquetas sin archivo directo.
4. Adquirir 29 XML regionales con contenido y conservar los 30 XML base previamente adquiridos. Se excluyen los 34 stubs y no se crean archivos ficticios para alias.
5. Calcular SHA-256 sobre bytes UTF-8 y registrar etiqueta, path, byteLength, hash y Unicode-3.0 en `VARIANT_MANIFEST.json`.
6. Incorporar el verificador propio y una prueba que ejecuta la validación de los 29 archivos.

**Archivos nuevos:** 29 XML en `data/reference/cldr/49/common/main/`; `data/reference/cldr/49/VARIANT_MANIFEST.json`; `docs/CLDR49_VARIANTES_REGIONALES_ADQUIRIDAS.md`; `scripts/verify-cldr-variant-reference-data.mjs`; `tests/cldr-variant-reference-data.test.mjs`.

**Archivos actualizados:** `package.json` (script de verificación), README del snapshot, documentación CLDR base, guía maestra, estado y plan.

**Resultado de adquisición:** 29 archivos/6.140.835 bytes regionales, 18 grupos de idioma; 30 XML base permanecen intactos.

**Límites:** los datos son CLDR externo bajo Unicode-3.0, reference-only y fuera de runtime. 34 etiquetas solo tienen XML de identidad y 4 necesitan resolver alias/likely-subtags. Los archivos CLDR no aportan diccionarios, corpus literarios, treebanks ni gold revisado. No se modifican paquetes propios.

**Estado final de datos:** 0/30 paquetes propios completos; 0/97 variantes con recursos propios aprobados; 0/1358 pares family×variant aprobados; G-DATA-30 y LNG-012 continúan bloqueadas.

**Pruebas:** existe una nueva prueba que invoca el verificador local; typecheck/build/test/CI del conjunto actualizado quedan pendientes hasta consultar y registrar la ejecución del workflow correspondiente. No se declara CI exitosa por la mera creación del test.

## 2026-11-30 — LNG-011B.7: adquisición de archivos suplementarios CLDR 49

**Objetivo:** incorporar datos oficiales que describen alias/likely-subtags, plurales, ordinales, numeración, day periods y rasgos gramaticales, como referencia externa para estudiar las 30 lenguas y resolver herencia regional.

**Pasos ejecutados:**
1. Consultar el árbol Git `common/supplemental` del mismo commit inmutable CLDR 49.
2. Identificar 7 recursos de datos y descargar su contenido original.
3. Calcular byteLength y SHA-256 UTF-8 por archivo; guardar metadatos en `data/reference/cldr/49/SUPPLEMENTAL_MANIFEST.json`.
4. Preservar el `LICENSE` Unicode-3.0 global del snapshot. Tres de los archivos contienen SPDX inline y cuatro no; la licencia global se conserva y el verificador aplica esa procedencia sin inventar avisos SPDX.
5. Añadir verificador local, prueba automatizada y comando npm.

**Archivos:** 7 recursos, 1.244.989 bytes. Ver `docs/CLDR49_SUPPLEMENTAL_ADQUIRIDOS.md`.

**Límites:** referencia externa CLDR; no software, no runtime, no léxicos/corpus/treebanks/gold propios. La presencia de likely-subtags y alias permite iniciar la resolución documentada de `zh-CN`, `zh-TW`, `zh-HK` y `no-NO`, pero no marca esos tags como cubiertos hasta completar y probar la cadena de herencia.

**Pruebas:** test y verificador agregados; CI del commit actualizado pendiente. No declarar éxito sin revisar workflow.

## 2026-11-30 — LNG-011B.8: auditoría de cuatro etiquetas por likely-subtags y herencia

**Objetivo:** resolver los cuatro nombres CLDR sin XML directo sin crear archivos ficticios ni contar locales heredados como datos regionales independientes.

**Evidencia fuente:** se inspeccionaron likelySubtags.xml y supplementalMetadata.xml del commit inmutable. Las reglas encontradas son zh→zh_Hans_CN, zh_TW→zh_Hant_TW, zh_HK→zh_Hant_HK y no→no_Latn_NO. Los aliases no_bokmal→nb y no_nynorsk→nn se conservaron como aliases específicos, no como equivalencia de todo el grupo no.

**Implementación:** nuevo scripts/audit-cldr-locale-aliases.mjs; test tests/cldr-locale-aliases.test.mjs; comando npm audit:cldr-locale-aliases; documento docs/CLDR49_ALIAS_HERENCIA_4_ETIQUETAS.md. Se verifica además que zh_CN, zh_TW, zh_HK y no_NO no existan directamente y que cada locale presente se clasifique como content-bearing o identity-only.

**Decisión de datos:** zh-HK usa zh_Hant_HK (archivo con contenido); zh-CN y zh-TW resuelven a ficheros de identidad y heredan de zh/zh_Hant; no-NO conserva el grupo no y sus datos de no.xml, sin forzar Bokmål o Nynorsk.

**Validación:** la suite de Área 1 del workflow más reciente aún no ha terminado. No declarar test aprobado hasta consultar run.

**Sin promoción:** no se modifican paquetes propios ni se inicia interpretación; G-DATA-30 sigue bloqueada.

## 2026-11-30 — preservación separada de cinco XML CLDR identity-only

Se añadieron cinco archivos pequeños de fuente oficial: zh_Hans.xml, zh_Hans_CN.xml, zh_Hant_TW.xml, nb_NO.xml y nn_NO.xml. Se creó `data/reference/cldr/49/IDENTITY_ONLY_MANIFEST.json` con tamaños y SHA-256 (2.342 bytes en total).

Se preservan para verificar identidad y herencia. No contienen payload local tras `</identity>`, por lo que no se incorporan a `VARIANT_MANIFEST.json` ni se cuentan como datos regionales sustantivos. La prueba `cldr-locale-aliases.test.mjs` cubre integridad y ausencia de payload.

Validación: ejecución CI de la versión con estas pruebas pendiente. No declarar green hasta leer el resultado.

## 2026-11-30 — LNG-011B.9: adquisición de los 20 XML suplementarios CLDR

Se completó la adquisición de los 20 XML publicados en `common/supplemental/` en el commit CLDR 49 fijado. Los siete recursos iniciales se conservaron y se añadieron trece más: attributeValueValidity, characters, coverageLevels, genderList, languageGroup, languageInfo, metaZones, pluralRanges, rgScope, subdivisions, supplementalData, units y windowsZones.

**Resultado:** 20 archivos, 2.231.696 bytes. Se actualizó `SUPPLEMENTAL_MANIFEST.json` a `REF-CLDR49-SUPPLEMENTAL-20`, con ruta, tamaño, SHA-256 y declaración SPDX inline por archivo. La licencia Unicode-3.0 global del snapshot sigue preservada. El verificador reconoce los formatos históricos de copyright (Copyright o ©) y avisos de términos que pueden tener saltos de línea.

**Validación automatizada actualizada:** `verify-cldr-supplemental-reference-data.mjs` y `cldr-supplemental-reference-data.test.mjs` esperan 20 recursos. La ejecución CI de este cambio sigue pendiente de confirmar.

**Límite:** datos externos de internacionalización/locale; no son diccionarios completos, paradigmas morfológicos, sintaxis, corpus literarios ni gold. Los paquetes propios siguen 0/30 completos.

## 2026-11-30 — LNG-011B.10: incorporación de datos UCD 18.0.0

**Objetivo:** incorporar datos Unicode reales para respaldar la preservación de escrituras, caracteres, combinantes, normalización, bidi y segmentación a nivel transversal de los 30 idiomas.

**Fuente:** `unicode-org/unicodetools`, commit `013a5971c6dd7b2129a4048a58a0db38d289f2dd`, UCD 18.0.0. Se usaron Git blobs de origen y se verificó su longitud en bytes UTF-8 antes de crear el commit de datos.

**Adquisición:** 28 archivos, 10.214.045 bytes. Incluyen Scripts, ScriptExtensions, UnicodeData, DerivedCoreProperties, normalización, categorías índicas, bidi/shaping, segmentación grafema/palabra/oración y sus pruebas, Emoji y otros datos de propiedades. Manifiesto: `data/reference/ucd/18.0.0/MANIFEST.json`. Licencia oficial Unicode License V3 preservada.

**Integridad:** hash SHA-256 y Git blob SHA de origen guardados por archivo. Nuevo script `verify-ucd-reference-data.mjs`, prueba `ucd-reference-data.test.mjs` y comando npm `verify:ucd-reference`.

**Documentación:** `docs/UCD18_REFERENCIA_ADQUIRIDA.md`, README local del snapshot y este registro.

**Límites:** subset curado, no UCD completa; excluye Unihan completo, BidiTest, charts y software. Es referencia externa y fuera de runtime. Sus propiedades no identifican idioma natural ni sustituyen diccionarios/corpus/gold.

**Validación:** CI de los cambios de verificador y prueba pendiente de confirmación. No afirmar que el test ha pasado hasta consultar el workflow.

## 2026-11-30 — LNG-011: auditoría de entrada original y bloqueo de contenido de terceros

- **Objetivo:** continuar exclusivamente la adquisición efectiva de datos lingüísticos para los 30 idiomas respetando la regla del propietario: proyecto 100 % original, sin incorporar contenido de terceros.
- **Inspección:** se revisaron las instrucciones, la prioridad maestra, el formato de paquetes propios, el contrato JSONL, el flujo `stage-own-data`, el auditor y el árbol completo de la carpeta `1/`.
- **Resultado propio:** los 30 manifiestos `data/own-language-packs/packages/{code}/manifest.json` están vacíos de recursos; no hay archivos de origen propios registrados. Permanecen 97 variantes objetivo, 14 familias por variante y 1.358 pares familia × variante pendientes. Estado: **0/30**.
- **Resultado de procedencia:** el repositorio mantiene 125 archivos de referencia de terceros separados de los paquetes propios (91 CLDR, 31 UCD y 3 IANA). No se descargaron ni se incorporaron recursos externos durante esta tanda. Esos snapshots no pueden contabilizarse como adquisición propia y requieren limpieza coordinada si el criterio literal es eliminar todo contenido de terceros del repositorio.
- **Decisión:** no generar corpus sintéticos ni rellenar referencias de autoría, permisos, fuentes, privacidad o revisión. El contrato de corpus exige documentos originales auténticos; gold requiere revisión humana doble y adjudicación. Inventar cualquiera de estas evidencias convertiría el progreso en falso.
- **Bloqueo:** no hay materiales originales aportados al área ni expedientes de cesión listos para ingreso. El importador existente puede incorporar los archivos cuando estén disponibles; esta sesión no tenía una fuente legítima que pudiera procesar.
- **Cambios:** se actualizó esta prioridad maestra, el estado y la bitácora para hacer vinculante la regla original-only y conservar el conteo real.
- **Pruebas:** no se ejecutaron typecheck/build/tests; actualización documental únicamente.

## 2026-11-30 — UCD 18.0 ampliada: LineBreakTest

Se incorporó el archivo fuente `auxiliary/LineBreakTest.txt` del mismo commit inmutable UCD 18.0.0, con Git blob SHA `ee34b281ba67c3c6fd846504e8da24e08cbf8092`, tamaño de árbol 3.178.750 bytes. La selección UCD sube a 29 archivos y 13.392.795 bytes; se ajustaron manifest, test y validador.

El lote ahora incluye datos y conformance tests para grafemas, palabras, oraciones y saltos de línea. `BidiTest.txt` continúa como brecha: no se pudo recibir el archivo completo. No se cuenta como adquirido.

## 2026-11-30 — Primera adquisición de contenido original en los 30 idiomas (LNG-011B.5)

- **Acción:** creación y registro de una semilla léxica original en los 30 paquetes propios.
- **Contenido:** 16 entradas por idioma (480 en total), con lema, concepto interno, categoría gramatical inicial, glosa y definición española original.
- **Archivos:** `resources/own-core-lexicon-0.1.0.jsonl` en cada paquete y manifiestos actualizados a `0.0.1`.
- **Procedencia:** material redactado para el proyecto en esta sesión; no se descargaron ni importaron corpus, diccionarios, ejemplos o datasets externos.
- **Integridad:** SHA-256 y byteLength calculados sobre cada JSONL UTF-8; 30 archivos con 16 líneas JSON válidas cada uno.
- **Revisión:** los 30 recursos quedan `pending`; solo están cubiertos los tags base (30/97) y la familia lexicon. Ningún paquete está READY_OFFLINE; G-DATA-30 sigue bloqueada.
- **Validación pendiente:** ejecutar `npm --prefix 1 run audit:own-data` para verificar nuevamente los bytes en custodia. No se atribuyen typecheck/build/tests de software a una tanda de datos/documentación.
- **Próximo paso:** ampliar el léxico propio y crear las restantes familias con contenido original, sin incorporar recursos de terceros.

## 2026-11-30 — Verificación remota completa de LNG-011B.5

- **Snapshot:** `b57dcf1e417b5e0c93ae00e9692218940baa260f`.
- **Método:** lectura del JSONL y del manifiesto correspondiente desde GitHub para cada uno de los 30 idiomas; recálculo de SHA-256 y longitud UTF-8 exacta.
- **Resultado:** 30/30 digests coincidentes; 30/30 longitudes coincidentes; 16/16 líneas JSON válidas por archivo; 480 entradas verificadas.
- **Muestra multiescritura:** inglés y tamil verificados primero por separado; después la misma comprobación completa cubrió todos los idiomas.
- **No ejecutado:** auditor local `npm --prefix 1 run audit:own-data`, typecheck/build y suite completa. No se presenta esta revisión de bytes como ejecución de esas pruebas.
- **Estado:** recurso propio inicial registrado para los 30 idiomas base; aprobación lingüística pendiente; G-DATA-30 bloqueada.

## 2026-11-30 — LNG-011B.6: expansión original de léxico, 960 registros nuevos

- **Objetivo:** profundizar los datos léxicos propios de los 30 idiomas sin incorporar contenido de terceros.
- **Contenido:** 32 conceptos (24 sustantivos y 8 verbos) por idioma; total 960 filas nuevas. Se utilizaron IDs conceptuales estables, lema, POS inicial, glosa y definición semántica en español.
- **Persistencia:** un segundo JSONL versionado por idioma (`own-expanded-lexicon-0.2.0.jsonl`) y manifiestos `0.0.2`; se preservó sin modificación el primer recurso `0.1.0`.
- **Controles:** 30 idiomas presentes, 32 filas por JSONL, parseo de cada línea, SHA-256 con vectores de control y byteLength en UTF-8 comprobados antes de la escritura.
- **Revisión lingüística:** pendiente en los 30 recursos; las variantes no base y las otras 13 familias continúan pendientes.
- **Pruebas no ejecutadas:** auditor local del paquete, typecheck/build y suite integrada. La comprobación previa de datos no se presenta como CI.
- **Próximo paso:** verificar bytes desde main, ejecutar el auditor en CI/local cuando haya runner Node y continuar con formas flexivas/variantes y otras familias propias.

## Verificación remota posterior a LNG-011B.6 — 2026-11-30

Se recuperaron desde `main` los JSONL y manifiestos de los 30 idiomas y se recalcularon las huellas sobre bytes UTF-8:

- Recursos de expansión presentes: **30/30**.
- Filas JSON válidas por archivo: **32/32**; total **960/960**.
- SHA-256 declarado igual al recalculado: **30/30**.
- byteLength declarado igual a los bytes UTF-8 recalculados: **30/30**.
- Versiones de manifiesto: `0.0.2`, con dos recursos léxicos en cada paquete.
- Estado de CI/status checks consultado para el commit `a2a16f644100cb21d19e7af7a7cab8ae9fec0010`: no se devolvieron status checks; no se atribuye una ejecución de CI.
- No ejecutado en esta sesión: `npm --prefix 1 run audit:own-data` local, typecheck/build ni suite completa.

La comprobación remota confirma que los archivos publicados están presentes e íntegros respecto de sus manifiestos. No certifica exactitud lexicográfica, variante regional ni calidad lingüística. Los 30 recursos permanecen `pending`; G-DATA-30 sigue bloqueada.

## 2026-11-30 — LNG-011B.7: muestras originales de escritura y Unicode

- **Objetivo:** incorporar datos ortográficos propios para los 30 idiomas, separados del léxico y sin utilizar tablas o corpus ajenos.
- **Contenido:** 6 muestras por idioma (180), incluyendo escritura básica, letras/secuencias distintivas, marcas/composición, puntuación, cifras y mezcla de escritura.
- **Evidencia:** cada fila conserva el texto literal y un arreglo `codePoints` derivado por iteración de puntos de código; 30 archivos JSONL independientes.
- **Persistencia:** manifiestos `0.0.3` con tres recursos por idioma: dos léxicos y uno de escritura/Unicode.
- **Controles previos:** seis filas, texto no vacío, conteo de puntos de código, SHA-256 y byteLength comprobados antes de publicar.
- **Revisión:** pendiente por idioma y variante; los ejemplos no constituyen una norma ortográfica ni una tabla Unicode exhaustiva.
- **Próximo paso:** verificar los 30 recursos desde main, ejecutar auditor local y continuar con morfología/sintaxis de origen propio sin marcar revisión no realizada.

## 2026-11-30 — Verificación remota completa de LNG-011B.7

- **Snapshot de datos:** `9a868fb225077b6d597688a335cc98062d0fc43e`.
- **Resultado:** 30/30 archivos presentes; 6 filas JSON por idioma (180); SHA-256 30/30 coincidente; byteLength UTF-8 30/30 coincidente.
- **CI/status:** consulta de status checks sin resultados. No se afirma que workflow o test local haya corrido.
- **Pendiente:** ejecutar `npm --prefix 1 run audit:own-data` en Node, revisión lingüística independiente y ampliación de tags regionales.


# Entrega léxica original asistida por IA v0.3.0 — 2026-12-01

**Rama:** `main` · **Área:** `1/` · **Política:** PROPIO-01 · **Estado:** borrador candidato, revisión lingüística pendiente.

## Alcance incorporado

Se añadió un archivo independiente por cada código base, en `data/own-language-packs/packages/{code}/resources/own-expanded-lexicon-0.3.0.jsonl`. Cada archivo contiene 32 conceptos nuevos: BREAD, MILK, EGG, SALT, SUGAR, FRUIT, VEGETABLE, MEAT, CLOTHING, SHOE, TABLE, CHAIR, BED, KITCHEN, SCHOOL, TEACHER, STUDENT, DOCTOR, MARKET, MONEY, MORNING, EVENING, WEEK, MONTH, YEAR, TODAY, TOMORROW, YESTERDAY, LOVE, FEAR, ANGER y HOPE. Cada fila registra lema, clase gramatical inicial, glosa y definición española común, etiqueta base, marca explícita de autoría asistida por IA y revisión pendiente.

La entrega comprende **32 × 30 = 960 registros** en 30 JSONL. Los 30 manifiestos avanzaron de `0.0.3` a `0.0.4` y registran el cuarto recurso léxico. Los 32 registros son candidatos de vocabulario y no una base lexicográfica exhaustiva.

| Código | Idioma | Registros |
|---|---|---:|
| en | Inglés | 32 |
| zh | Chino mandarín | 32 |
| es | Español | 32 |
| fr | Francés | 32 |
| de | Alemán | 32 |
| ru | Ruso | 32 |
| ja | Japonés | 32 |
| pt | Portugués | 32 |
| it | Italiano | 32 |
| ar | Árabe | 32 |
| ko | Coreano | 32 |
| nl | Neerlandés | 32 |
| hi | Hindi | 32 |
| bn | Bengalí | 32 |
| ur | Urdu | 32 |
| tr | Turco | 32 |
| pl | Polaco | 32 |
| sv | Sueco | 32 |
| fa | Persa (farsi) | 32 |
| id | Indonesio | 32 |
| vi | Vietnamita | 32 |
| el | Griego | 32 |
| he | Hebreo | 32 |
| uk | Ucraniano | 32 |
| ro | Rumano | 32 |
| cs | Checo | 32 |
| th | Tailandés | 32 |
| da | Danés | 32 |
| no | Noruego (Bokmål como base) | 32 |
| ta | Tamil | 32 |

## Trazabilidad de publicación

- `98f6dc20decc10a94f7b67b35ca57074e16de439` — en, zh, es, fr, de, ru.
- `0cc23e0415e2c8b89a91d5130fa5d78d44796db0` — ja, pt, it, ar, ko, nl.
- `03926c26fcd4ff769a133bdb805f07614a64a21d` — hi, bn, ur, tr, pl, sv.
- `00c93c7585319d04d836c21bcd81a5f75f75ea9a` — fa, id, vi, el, he, uk.
- `3276798aee15c4c4c62287a87f756628d6471b80` — ro, cs, th, da, no, ta.

## Verificación remota realizada

Se volvieron a recuperar desde GitHub los 30 manifiestos y los 30 JSONL del nuevo recurso. Para cada paquete se comprobó: versión `0.0.4`; existencia del recurso esperado; 32 líneas; parseo JSON de cada fila; idioma y variante base; marca de autoría `assistant-generated-original-draft`; `reviewStatus=pending-native-speaker-review`; recálculo de longitud UTF-8 y SHA-256 comparado con el manifiesto. Resultado: **30/30 archivos íntegros; 960/960 filas parseables; 30/30 hashes y longitudes coincidentes**. La implementación SHA-256 usada se comprobó además con el vector estándar de control `abc`.

Esta comprobación es una verificación remota de formato e integridad del lote; no equivale al auditor oficial local, revisión humana ni validación lingüística experta.

## Estado acumulado y límites

- Léxico: 80 borradores candidatos por idioma base (16 core + 32 expansión 0.2.0 + 32 expansión 0.3.0): **2.400 registros** en total.
- Ortografía/Unicode: 6 muestras candidatas por idioma base: **180 registros**.
- Familias presentes: `lexicon` y `orthography-unicode` (2 de 14), solo para los 30 tags base (30 de 97). Cobertura declarada: **60 de 1.358 pares familia × variante**; faltan 1.298 pares.
- Todas las entradas nuevas permanecen pendientes de revisión por hablantes competentes. No se registraron revisores, evidencias de aprobación ni adjudicaciones ficticias.
- No se importaron diccionarios, corpus ni datasets de terceros para redactar esta tanda. Los lemas son propuestas asistidas por IA, no transcripciones ni corpus documentales de hablantes.
- No se adquirieron corpus literarios auténticos, corpus de diálogo ni gold; no se cubren variantes regionales con los datos base.
- **G-DATA-30 continúa BLOQUEADA; 0/30 paquetes READY_OFFLINE.** Esta entrega no satisface por sí sola el mandato de obtener material auténtico ni habilita LNG-012.

## Pruebas no ejecutadas

No se ejecutaron en esta sesión `npm --prefix 1 run audit:own-data`, typecheck, build ni la suite Node completa, porque el checkout local de la carpeta del repositorio no está disponible en este entorno. No se atribuye éxito de CI a estos commits. La verificación remota anterior sí se ejecutó sobre el contenido publicado.

## Siguiente paso obligatorio

Continuar la adquisición de material verdaderamente original del equipo o de autores encargados con cesión verificable, en especial muestras y anotaciones que permitan completar las 12 familias restantes. Mantener revisión pendiente hasta recibir evidencia humana real; cubrir variantes regionales con recursos independientes. El auditor oficial debe ejecutarse en el checkout del proyecto y G-DATA-30 no se cierra hasta que sus 30 paquetes alcancen `READY_OFFLINE`.

## Corrección posterior a CI — resguardo del lote v0.3.0 (2026-12-01)

El tercer lote elevó temporalmente a 80 el recuento de filas por idioma; la prueba de Área 2 fija 48 y dos recursos, y el workflow `46574829593` detectó `80 !== 48`. Para no modificar `2/`, los 30 JSONL se trasladaron a `packages/{code}/drafts/`, se quitaron de `manifest.resources` y se restauraron los manifiestos a `0.0.3`. No se perdió contenido.

Commits de resguardo: `d8e34218819e8e8955d7c013d62715cb6baeb3ef`, `c1c25daf15aca9b7b76b9381a6fe7c86c9c26f29`, `6ecba0131a7218ece3758deca456cc184b3080f9`, `0ada939991e7c11a7de9cf670978fde87adccfb8` y `6b7932b7536a25ce5367cb11b5b05b1a4fbbeaca`.

Los 30 borradores se verificaron después del movimiento: 32 filas JSONL cada uno, metadatos y etiquetas correctos, byteLength y SHA-256 coincidentes. Se añadieron índice, verificador ejecutable y test dedicado. Los borradores no están en runtime.

CI para HEAD `f3d440fff9abd15c244fd52c967abf93bf5004c0`: typecheck/build correcto, Área 2 818/818, integración 21/21; Área 1 931/934 (3 fallos CLDR/UCD) y Área 3 1.156/1.157 (fallo `zh-Hans`). No se tocaron esas áreas.

Estado: paquetes activos = 1.440 filas léxicas en 60 recursos y 180 muestras Unicode; borrador adicional = 960 filas. Todas las filas siguen pendientes de revisión humana; no son corpus ni gold. G-DATA-30 sigue bloqueada; 0/30 READY_OFFLINE.


## 2026-12-01 — corrección de SHA-256 del registro léxico v0.3.0

En la auditoría del commit `f5e76165ae3c61f2e46fcf54324540b5577beabf` se detectaron 24 SHA-256 desactualizados en `data/own-language-packs/drafts/lexicon-v0.3.0/registry.json`. Se recalcularon sobre el contenido UTF-8 exacto de los 30 JSONL y se corrigieron solo los campos `sha256` del registro; no se modificaron los archivos lingüísticos ni los manifiestos funcionales.

La ejecución `46577337892` confirmó que la prueba `30 borradores v0.3.0 están íntegros y separados del intake funcional` pasó. Área 1 quedó en 932/935 pruebas; sus tres fallos restantes son dos verificaciones UCD (conteo 28/29 y digest pendiente de `auxiliary/LineBreakTest.txt`) y la verificación de hashes del snapshot CLDR suplementario. Área 2 pasó 821/821; Área 3 quedó 1169/1172; la integración cruzada pasó 21/21. Estos resultados pertenecen al commit probado y no equivalen a CI global verde.

El lote v0.3.0 continúa como borrador asistido por IA, fuera de `manifest.resources`, con revisión lingüística y de derechos pendiente. No se incorpora a cobertura aprobada, no se declara corpus humano/gold y no cambia G-DATA-30: 0/30 READY_OFFLINE, gate BLOQUEADO.




## Corrección definitiva de integridad y compatibilidad — 2026-12-01

Las huellas SHA-256 del índice preliminar se habían calculado sobre una representación textual intermedia y no coinciden con los bytes exactos leídos por Node; la prueba de CI detectó el error. Se reemplazan por identificadores `gitBlobSha1` obtenidos del árbol de GitHub. El test recalcula el hash del objeto Git desde los bytes (`blob {length}\0` + contenido) y calcula además SHA-256 directamente con `node:crypto`. Esta referencia binaria sustituye a los hashes preliminares.

El borrador sigue separado en `packages/{code}/drafts/`; los manifiestos siguen en `0.0.3`, con 48 filas léxicas activas por idioma. No activar hasta resolver el contrato 48/2 de Área 2 y obtener revisión humana.

Verificador: `npm run verify:lexicon-drafts`; índice exacto: `data/own-language-packs/drafts/lexicon-v0.3.0/registry.json`.


## 2026-12-01 — preparación de 180 muestras tipográficas originales

- Familia siguiente seleccionada: `punctuation-typography`, ausente en los 30 paquetes.
- Se redactó un borrador por idioma base: seis tipos de muestra × 30 idiomas = 180 filas JSONL. Los ejemplos son originales para el proyecto y no incorporan material de terceros.
- Cada fila registra escritura/dirección, tag base, texto exacto, puntos de código, nota de alcance, autoría asistida y revisión/derechos pendientes.
- El índice registra seis IDs y SHA-256 por idioma, byteLength general y digest del archivo. El verificador calcula SHA-256/Git blob SHA-1, comprueba UTF-8, tipos, conteos y puntos de código.
- Los datos permanecen en `drafts/`, no se registran en `manifest.resources` y no cambian el contrato de Área 2. No se declara cobertura aprobada.
- **Pruebas:** implementadas en `tests/punctuation-typography-drafts.test.mjs`; ejecución CI/local aún pendiente al registrar este cambio.
- **Límites:** borrador IA, no corpus humano, no gold, revisión nativa y derechos pendientes; solo 30 tags base. G-DATA-30 permanece bloqueada y 0/30 READY_OFFLINE.


## Evidencia CI — muestras tipográficas v0.1.0 (2026-12-01)

Commit de datos probado: \`d72fd65bd40637e3573d917f25a077d64a373fdd\` (\`feat(area-1): add original punctuation samples for 30 languages\`).

- Typecheck y build de las áreas 1, 2 y 3: **correctos**.
- Área 1: **934/937** pruebas. Las dos pruebas nuevas de puntuación/tipografía pasaron: verificación de 180 filas en 30 idiomas y rechazo de alteración de bytes. Los tres fallos restantes son ajenos al lote: hashes del snapshot CLDR suplementario, conteo UCD 29 frente a 28 y digest de \`auxiliary/LineBreakTest.txt\`.
- Área 2: **798/800**. Dos módulos de prueba preexistentes no pudieron parsearse por un error de sintaxis en \`2/tests/entity-mentions.test.mjs\` y \`2/tests/reviewed-descriptive-references.test.mjs\`. No se modificaron archivos de Área 2.
- Área 3: **1180/1180**.
- Integración real entre áreas: **21/21**.
- Workflow global: **FAILURE** por los fallos anteriores; no se declara CI global verde.

El lote tipográfico sigue fuera de \`manifest.resources\`, con revisión nativa y confirmación formal de derechos pendientes. No es corpus empírico ni gold, solo cubre los 30 tags base y no añade cobertura aprobada. G-DATA-30 permanece BLOQUEADA y los paquetes READY_OFFLINE siguen en 0/30.


## 2026-12-01 — LNG-011B.13: validación tipada de léxico propio

- **Objetivo:** impedir declarar como lexicon cualquier archivo arbitrario y elevar falsamente cobertura.
- **Añadidos:** src/language-lexicon-jsonl.ts, tests/language-lexicon-jsonl.test.mjs, docs/LANGUAGE_LEXICON_JSONL.md.
- **Modificados:** src/index.ts, scripts/stage-own-language-resource.mjs, scripts/audit-own-language-packages.mjs y tests/stage-own-language-resource.test.mjs.
- **Implementación:** JSONL estructurado; 16 entradas mínimas por variante; identidad idioma/variante; IDs y conceptos únicos; procedencia propia declarada; revisión por entrada con dos revisores, evidencia y timestamp. Staging contrasta cada lote con recursos previos y el auditor repite la comprobación offline.
- **Datos:** sin cambios en paquetes/manifiestos. Los 48 registros activos por idioma siguen pendientes y no son corpus empírico.
- **Pruebas:** 13 pruebas unitarias nuevas y tres pruebas de staging para aceptación, mínimo, conservación de bytes y duplicación entre recursos. La aprobación de calidad debe esperar el resultado de CI.
- **Límites:** el código no certifica corrección lingüística, derechos, competencia real de revisores ni representatividad.
- **Gate:** no se promovieron datos; G-DATA-30 sigue BLOQUEADA.


## 2026-12-01 — LNG-011B.14: validación de ortografía y Unicode propios

- **Añadidos:** src/language-orthography-jsonl.ts, tests/language-orthography-jsonl.test.mjs, tests/own-language-orthography-real-packages.test.mjs, docs/LANGUAGE_ORTHOGRAPHY_JSONL.md.
- **Modificados:** src/index.ts, scripts/stage-own-language-resource.mjs, scripts/audit-own-language-packages.mjs y tests/stage-own-language-resource.test.mjs.
- **Contrato:** seis tipos obligatorios por variante; texto y codepoints coincidentes; validación de Unicode; IDs/tipos únicos dentro y entre recursos; origen propio y revisión individual doble con evidencia.
- **Datos:** no se generaron ni alteraron muestras/manifiestos. Los 180 ejemplos presentes siguen pendientes de revisión nativa.
- **Pruebas añadidas:** 13 casos unitarios, tres casos de staging y recorrido de los 30 paquetes con hash, bytes y contenido Unicode.
- **Validación:** CI pendiente de confirmar; no se declara suite verde.
- **Gate:** sin promoción de datos; G-DATA-30 permanece BLOQUEADA.


## CI de adquisición: verificación real en 30 paquetes — 2026-12-01

Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46582265331 (commit probado a42d1e72a5b4da05d6563484c104e3a3e8e5a35e).

- Type-check y build de las tres áreas: **correctos**.
- Área 1: **968/971** pruebas. Las pruebas nuevas del léxico y ortografía Unicode, las validaciones de staging y las dos comprobaciones de recursos reales en los 30 idiomas pasaron. Se verificaron 60 JSONL léxicos / 1.440 filas y 30 JSONL Unicode / 180 muestras; bytes, SHA-256, UTF-8, estructura, codepoints y unicidad.
- Área 2: **855/855**.
- Área 3: **1185/1190**; permanecen cinco fallos en pruebas del contrato de idiomas/variantes (595, 600, 601, 602, 617), fuera de esta modificación de Área 1.
- Integración entre áreas: **21/21**.
- El workflow general queda **FAILURE**, no verde. Los tres fallos restantes de Área 1 son previos y están en verificación de referencias CLDR/UCD: prueba 320 (hashes de XML suplementarios CLDR), y 941/943 (manifiesto y verificación de archivos UCD). No se alteraron ni corrigieron esos recursos externos.

Las nuevas pruebas no aprobaron los datos: el resultado solo demuestra integridad estructural y de bytes. Los 1.440 registros léxicos y 180 muestras Unicode siguen siendo contenido original asistido por IA con revisión nativa pendiente. G-DATA-30 permanece BLOQUEADA; 0/30 READY_OFFLINE.


## 2026-12-01 — LNG-011B.15: validación de puntuación y tipografía propia

- **Añadido:** src/language-punctuation-jsonl.ts, tests/language-punctuation-jsonl.test.mjs, docs/LANGUAGE_PUNCTUATION_JSONL.md.
- **Prueba del material actual:** tests/own-language-punctuation-draft.test.mjs; valida 180 filas, 30 idiomas, seis tipos por idioma, hash y revisión/derechos pendientes.
- **Integración:** stage-own-language-resource.mjs valida lotes punctuation-typography JSONL y contrasta recursos existentes del paquete; audit-own-language-packages.mjs repite el esquema offline. Otros formatos genéricos conservan su ruta.
- **Pruebas de staging:** conservación de bytes, bloqueo de aprobación con derechos pendientes y rechazo de tipos duplicados entre recursos.
- **Datos:** no se crean ni promueven filas nuevas; el borrador sigue fuera de manifiestos y no aumenta los 60 pares activos.
- **Límites:** aprobación lingüística y de derechos son controles independientes; referencias no autentican personas ni titularidad. Ningún texto externo incorporado.
- **CI:** pendiente de confirmar.


## CI de punctuation-typography — verificación 2026-12-01

Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46583043969 (commit probado 3def0d3bc3aaea34d73e4af4e41b4f14c545b6ae).

Type-check y build de las tres áreas: correctos. La nueva suite de puntuación validó las 180 muestras originales de los 30 idiomas (seis tipos por idioma, SHA-256, revisión lingüística pendiente y derechos pendientes). También pasaron los tests de validación JSONL y las tres pruebas de staging: conservación de bytes, rechazo de aprobación con derechos pendientes y bloqueo de tipos duplicados. El bloque de puntuación no produjo fallos.

Resultado global: Área 1, 987/990 pruebas; las tres fallidas son las comprobaciones CLDR/UCD preexistentes (320, 960, 962). Área 2, 855/855. Área 3, 1185/1190; permanecen cinco fallos de contrato de idioma/variante (595, 600, 601, 602, 617), fuera de este cambio. Integración entre áreas, 21/21. Workflow general: FAILURE; no se declara CI verde.

El borrador de puntuación sigue unregistered-draft y no aumenta cobertura: no se añadió a ningún manifiesto y sus 180 muestras conservan revisión nativa y confirmación formal de derechos pendientes.


## Verificación cruzada de léxico v0.3.0 — CI 2026-12-01

Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46583625793 (commit probado 2dcef9ca558359839924ccaf901c0814aa13e013).

Type-check/build de las tres áreas: correcto. Área 1: **988/991**; las pruebas nuevas de validación de borradores, los 30 idiomas, el contrato léxico compartido y la mutación negativa de solapamiento pasaron. Tres pruebas ajenas a este cambio siguen fallando en referencias CLDR/UCD (320, 961, 963). Área 2: **855/855**. Área 3: **1185/1190**, con cinco fallos del catálogo de variantes (595, 600, 601, 602, 617). Integración entre áreas: **21/21**. Workflow global: **FAILURE**, no verde.

El verificador confirma 30 archivos de borrador con 32 filas por idioma (960), 60 recursos activos con 48 filas por idioma (1.440), y cero solapamientos de conceptId entre v0.3.0 y el contenido activo. La prueba negativa cambia una copia temporal de un concepto activo a BREAD y confirma que el verificador lo rechaza. v0.3.0 sigue fuera de manifiestos, revisión nativa pendiente; no aumenta la cobertura ni sustituye la integración pendiente con Área 2.


## Auditoría de la expansión léxica v0.3.0 — 2026-12-01

Se verificaron además **30 archivos de borrador v0.3.0, 32 términos por idioma (960 filas)**. El mismo validador JSONL aplicado a los recursos activos y a estos borradores confirma esquema válido y **cero solapamiento de conceptId** con los 1.440 términos activos (48 por idioma). Una prueba de mutación demuestra que el auditor rechaza el caso de solapamiento si se introduce artificialmente en una copia temporal.

Estos 960 términos siguen fuera de los manifiestos y no cuentan como adquisición aceptada. Son borradores originales asistidos por IA con revisión nativa pendiente. La integración permanece bloqueada hasta actualizar y probar el contrato/consumidor de Área 2; esta auditoría no cambia los 60 pares activos, los 1.298 pares faltantes ni el estado 0/30 READY_OFFLINE.

Ejecución de CI de la validación cruzada: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46583625793. Type-check/build correctos; nuevas pruebas aprobadas. Workflow global no verde por los tres fallos CLDR/UCD previos de Área 1 y cinco fallos del catálogo de variantes de Área 3.


## 2026-12-01 — LNG-011B.17: colección preliminar de textos originales para 30 idiomas

**Objetivo:** preparar muestras textuales originales distribuidas por todos los códigos base para revisión competente posterior, sin tratar borradores asistidos como corpus humano ni aumentar artificialmente la cobertura.

**Archivos añadidos**
- `data/own-language-packs/drafts/own-original-language-samples-30-v0.1.0.jsonl`: 90 registros UTF-8 JSONL, tres por código base.
- `scripts/verify-own-original-language-samples.mjs`: validación de estructura, IDs, idioma/tag, escritura/dirección declaradas, clase de muestra, autoría y estado de revisión; cálculo de byteLength/SHA-256.
- `tests/own-original-language-samples.test.mjs`: prueba de 30 idiomas/90 filas, estados pendientes y rechazo de lote incompleto.
- `docs/OWN_ORIGINAL_LANGUAGE_SAMPLE_DRAFTS_30.md`: descripción, tabla de alcance, requisitos de aceptación y limitaciones.

**Archivo modificado:** `package.json`, que expone `verify:original-language-samples`.

**Decisiones:** se eligió mantener el lote en `drafts/`, fuera de los 30 manifiestos. Los textos son redacciones originales asistidas por IA y no traducciones declaradas ni copia de corpus externos. Se eligieron tres géneros funcionales de muestra: prosa descriptiva, micro-narrativa y diálogo de dos turnos. Solo se cubren etiquetas base; variantes regionales adicionales permanecen sin datos.

**Revisión y riesgos:** la corrección lingüística nativa, variantes, titularidad/cesión, privacidad e independencia de fuentes no han sido acreditadas. Por ello cada registro marca revisión pendiente y exclusión de corpus empírico/gold. No se solicita al auditor funcional elevar el número de pares cubiertos.

**Verificación:** durante la preparación se comprobaron en memoria 30 códigos, 90 filas generadas, 90 IDs únicos y tres clases por idioma. El verificador/test están añadidos, pero aún **no se han ejecutado localmente ni en CI**. No se afirma que typecheck, build o pruebas hayan pasado en este commit. El SHA-256 definitivo se calcula al ejecutar el verificador sobre el archivo publicado.

**Estado:** 0/30 paquetes READY_OFFLINE; G-DATA-30 sigue bloqueada. El paso siguiente es ejecutar el verificador y las pruebas en CI; después obtener revisión nativa y expediente de derechos/privacidad reales. No promover estos borradores a recursos funcionales sin esa evidencia.


## Corrección de estado por CI — LNG-011B.17 (2026-12-01)

Se reemplaza el estado pendiente de la nota de creación anterior con la evidencia posterior del workflow 46692796574, commit `d3163b458a5c7b4aaff68fbda599304906826bfc`: typecheck/build de las tres áreas correctos; los tres nuevos tests de colección aprobados; Área 1 991/994 por tres verificaciones CLDR/UCD previas fallidas; integración entre áreas 21/21. El workflow completo queda FAILURE por errores en las suites de otras áreas y las tres pruebas de referencia de Área 1. Ver el informe específico en `docs/OWN_ORIGINAL_LANGUAGE_SAMPLE_DRAFTS_30.md`.

No se modificó ni recalculó ningún recurso CLDR/UCD, ni se editó otra área. El verificador nuevo se ejecutó indirectamente a través de sus pruebas, que calcularon un SHA-256 válido en ejecución; la suite no publica el digest como texto fijo. No se declara el comando CLI independiente como ejecutado.


## 2026-12-01 — AUT-DATA-30 y LNG-011B.18: crear lo que falte y cubrir variantes regionales

**Instrucción permanente incorporada:** el propietario ordenó crear directamente cualquier material faltante para avanzar, sin solicitar que el usuario aporte los datos. Se formalizó en `docs/REGLA_CREACION_PROPIA_Y_TRAZABILIDAD_30_IDIOMAS.md`, se agregó a `INSTRUCCIONES_IA.md`, `GUIA_MAESTRA_DOCUMENTACION.md` y al README de borradores.

**Entregable de datos:** lote JSONL con 67 párrafos candidatos originales, uno por cada etiqueta regional adicional del catálogo de 30 idiomas; al combinarse con los 30 códigos base de la colección anterior, existe al menos una muestra preliminar por cada una de las 97 etiquetas objetivo. El grupo noruego incluye bokmål y nynorsk como tags separados. La variante `ru-UA` contiene texto en ruso (no ucraniano) y especifica el ámbito de uso regional como candidato.

**Nuevos archivos:** `data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl`, `scripts/verify-own-regional-variant-seeds.mjs`, `tests/own-regional-variant-seeds.test.mjs`, `docs/OWN_ORIGINAL_REGIONAL_VARIANT_SEEDS_67.md`, `docs/REGLA_CREACION_PROPIA_Y_TRAZABILIDAD_30_IDIOMAS.md`.

**Actualizados:** `package.json`, `INSTRUCCIONES_IA.md`, `GUIA_MAESTRA_DOCUMENTACION.md`, `data/own-language-packs/drafts/README.md`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`, `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`.

**Verificación previa a publicación:** 67 filas generadas, 67 IDs/tags únicos, 30 códigos base representados, nueve muestras RTL, etiquetas declaradas exactamente según el catálogo adicional; la comprobación estructural local dentro de esta operación detectó y corrigió una primera inconsistencia de idioma de muestra en `ru-UA`. El verificador final y las pruebas automáticas quedan pendientes de CI sobre el commit publicado.

**Límites:** borrador asistido original; no se afirma aprobación humana/regional, cesión jurídica, representatividad empírica ni gold. No se modifican manifiestos de recursos ni se aumenta READY_OFFLINE. G-DATA-30 sigue bloqueada.


## 2026-12-01 — corrección del verificador de variantes regionales

Primera CI del commit `c730321e2604d0e2daa20f6bee10a0a8661bbe4e`: typecheck/build correcto; las tres pruebas nuevas de variantes fallaron porque el umbral `String.length >= 40` contaba unidades UTF-16 y rechazaba textos ideográficos más compactos. El caso de lote incompleto también falló antes de alcanzar el control de conteo, como consecuencia del mismo defecto.

Se corrigió el umbral para usar `[...text].length >= 20`, número de puntos de código y no unidades UTF-16. No cambia ni altera ningún texto regional, la cantidad 67, los estados pendientes ni los criterios de aceptación. Pendiente repetir CI en un commit que contenga la corrección.


## 2026-12-01 — LNG-011B.19: 134 textos regionales suplementarios

**Datos:** 134 textos nuevos (67 micro-narrativas + 67 diálogos) para las 67 etiquetas regionales adicionales. La colección previa ya aportaba un párrafo por tag regional; ahora cada variante tiene tres clases de muestra. Las 30 etiquetas base tienen otras tres muestras. Total: 291 borradores originales / 97 tags.

**Archivos añadidos:** `data/own-language-packs/drafts/own-regional-variant-supplement-134-v0.1.0.jsonl`, `scripts/verify-own-regional-variant-supplement.mjs`, `tests/own-regional-variant-supplement.test.mjs`, `docs/OWN_ORIGINAL_REGIONAL_VARIANT_SUPPLEMENT_134.md`.

**Modificados:** `package.json`, `data/own-language-packs/drafts/README.md`, `ESTADO_Y_PROGRESO.md`, `BITACORA_DE_DESARROLLO.md`, `PLAN_DE_TRABAJO.md`, `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`, `GUIA_MAESTRA_DOCUMENTACION.md` y la regla AUT-DATA-30.

**Validación de preparación:** 134 filas con campo `text` presente, 67 tags, 30 grupos lingüísticos, 67 filas por cada clase y mínimo 28 puntos de código. Se corrigió una primera serialización que omitió `text`; esa versión incompleta no se publicó. El archivo final está en GitHub, con SHA-256 por calcular mediante el verificador publicado.

**CI:** pendiente de ejecución sobre el HEAD que incluye la corrección de longitud Unicode de LNG-011B.18 y este lote. No se atribuye aprobación de pruebas todavía.

**Límites:** autoría asistida, un solo responsable, revisión nativa/regional/derechos/privacidad pendiente, no empírico ni gold, fuera de manifiestos; G-DATA-30 no cambia.


## CI consolidada — AUT-DATA-30, LNG-011B.18 y LNG-011B.19 (2026-12-01)

Sobre el HEAD `f1be208209c51e006d0ac836c23ccc3ec76e5ba0`, workflow 46696533948:
- Typecheck/build de las tres áreas correctos.
- Área 1 997/1000: pruebas de colección base 808–810 y regionales 811–816 aprobadas; tres fallos previos en CLDR supplemental (320) y UCD (970, 972).
- Área 2 887/889: dos fallos en el piloto de corpus asistido por IA, en su carpeta propietaria.
- Área 3 1202/1206: cuatro fallos de readiness/report/locale, en su carpeta propietaria.
- Integración cruzada 21/21.
- Workflow global FAILURE; no declarar CI verde.

Los seis tests nuevos verifican 67 tags, 134 textos, las dos clases por tag y rechazo de lotes incompletos. Las muestras base también pasan. Los archivos permanecen en `drafts/`; el éxito mecánico no cambia los estados pendientes ni convierte borradores en corpus empírico/gold. No se modificaron archivos fuera de `1/`.


## 2026-12-01 — LNG-011B.20: ortografía/Unicode regional, 402 muestras nuevas

**Objetivo:** cubrir la familia `orthography-unicode` en las 67 variantes regionales que carecían de muestras propias de esta familia, respetando el contrato JSONL 1.0.0 existente y sin recurrir a datasets o software de terceros.

**Datos:** 402 filas JSONL, seis tipos exactos por variante, 67 etiquetas únicas y 30 códigos base. Archivo `data/own-language-packs/drafts/orthography-regional-variants-67-v0.1.0/samples.jsonl`. El registro `registry.json` fija un SHA-256 de archivo `09353006abdef791006a3fe1bca83d37c546464189d859c37fb200f1d6a36443` y 409.576 bytes.

**Código y pruebas:** `scripts/verify-regional-orthography-drafts.mjs`, `tests/regional-orthography-drafts.test.mjs`, `docs/OWN_ORIGINAL_REGIONAL_ORTHOGRAPHY_67.md` y comando `verify:regional-orthography-drafts`. El verificador reutiliza `validateLanguageOrthographyJsonl` y `validateLanguageOrthographyCollection`, valida el inventario de 67 tags, seis tipos por tag, codePoints exactos, IDs únicos, SHA-256/longitud global y por variante y mantiene el lote no registrado.

**Validación de preparación:** 402 filas, 67 etiquetas, 30 grupos lingüísticos, seis muestras por variante y byteLength calculado desde UTF-8. El script de verificación y las pruebas automatizadas quedan pendientes de CI sobre el commit que incluya todos los archivos.

**Límites:** borradores asistidos originales; revisión nativa, regional y derechos pendientes; no son corpus empírico ni gold. No se escribieron manifiestos funcionales ni se aumenta cobertura oficial. G-DATA-30 sigue bloqueada.


## 2026-12-01 — cierre técnico LNG-011B.20 tras CI y corrección de integridad

La primera CI detectó que una muestra `mixed-script-sample` de `en-CA` terminaba en espacio. No se relajó el contrato: se recortaron espacios de borde de los textos/notas del lote, se recalcularon `codePoints`/`codePointCount`, los SHA-256 globales y por variante y el byteLength. El registro y el archivo publicado quedaron sincronizados.

**Digest final:** `b3171c72540f507dea20eec8622078f9736edde8d2433634807220d12ff0a691`; **409.466 bytes UTF-8**; 402 filas; 67 variantes; seis tipos por variante. Los cuatro tests nuevos pasaron en CI 46699327222 (casos 819–822).

**Resultados CI:** typecheck/build 3 áreas correctos; Área 1 1001/1004 por tres verificaciones CLDR/UCD previas; Área 2 891/891; Área 3 1215/1221 por seis fallos en sus pruebas de readiness/report/locale; integración entre áreas 21/21. Workflow global FAILURE. No se editó ninguna carpeta fuera de `1/`.

El hash anterior `09353006…` / byteLength 409.576 corresponde a la primera serialización, supersedida; el digest correcto es el de la versión final indicada arriba. No se modifica manifiesto funcional ni G-DATA-30.


## 2026-12-01 — LNG-011B.21: 402 sondas candidatas de grafemas

**Datos:** 402 filas JSONL, seis clases × 67 variantes regionales, 30 códigos base. Archivo `data/own-language-packs/drafts/grapheme-segmentation-regional-67-v0.1.0/samples.jsonl`; byteLength 258.052; SHA-256 `feb1c55337e20a2888457227e1edc7ca081334b037c1912ccfecca19f7da4871`.

**Clases:** `simple-script-run`, `combining-mark-sequence`, `script-specific-unit`, `punctuation-whitespace-probe`, `emoji-extended-grapheme-probe`, `mixed-script-probe`. Cada fila incorpora texto literal, clusters propuestos y límites UTF-16 candidatos.

**Archivos de soporte:** `scripts/verify-grapheme-segmentation-drafts.mjs`, `tests/grapheme-segmentation-drafts.test.mjs`, `docs/OWN_ORIGINAL_GRAPHEME_SEGMENTATION_67.md`, registro `registry.json`, script npm `verify:grapheme-segmentation-drafts`.

**Límite:** el verificador valida integridad de la propuesta, no exactitud normativa de los límites. Los clusters son asistidos, pendientes de revisión competente y no gold. No se incorpora a manifiestos ni se suma a pares aprobados. CI pendiente; no se declara validación hasta verla.


## 2026-12-01 — cierre de CI de LNG-011B.21 (402 sondas candidatas de grafemas)

CI 46700995728, HEAD `1cd7ad59c663ab4b55ccdebe63141e6af0fe41f8`: los cuatro tests nuevos pasaron (443–446). Type-check/build de Áreas 1 y 2 correctos. Área 1 1005/1008 por tres verificaciones CLDR/UCD preexistentes; Área 2 893/893 y auditoría transversal del corpus IA 30 idiomas/97 variantes correcta. El build de Área 3 falló en `3/src/multilingual-corpus-readiness.ts` con cinco diagnósticos TS2345/TS18048 por argumentos/variable `script` posiblemente indefinidos en líneas 176, 180 y 182. La suite de Área 3 y la integración real se omitieron por ese fallo. No se editó Área 3.

La colección final se mantiene en 402 filas, 67 tags, seis tipos por tag, 258.052 bytes, SHA-256 `feb1c55337e20a2888457227e1edc7ca081334b037c1912ccfecca19f7da4871`. Los tests solo prueban estructura, reensamblaje y offsets UTF-16; no prueban corrección gold de los límites. G-DATA-30 permanece bloqueada.


## 2026-12-01 — LNG-011B.22, plan operativo de captación original para 30 idiomas

Se añadió docs/PLAN_CAPTACION_ORIGINAL_30_IDIOMAS.md para convertir los requisitos PROPIO-01 y G-DATA-30 en un procedimiento de recepción por idioma y variante. Define la unidad de captación por tag BCP 47, el lote mínimo de corpus según LANGUAGE_CORPUS_JSONL.md, las áreas lingüísticas que deben cubrirse en los 30 idiomas, el flujo de derechos/privacidad/revisión, el uso de stage:own-data y audit:own-data, y la clasificación que impide contar borradores IA o fixtures como datos empíricos.

**Límite deliberado:** no se fabricaron corpus ni expedientes de derechos. No se recibió material original humano nuevo en esta tanda; no se modificaron manifiestos, hashes ni cobertura. G-DATA-30 continúa bloqueada y 0/30 paquetes completos acreditados. La siguiente acción que permite avanzar la adquisición real es recibir entregas originales de autores/lingüistas con derechos directos al proyecto y revisión competente documentada.

Commit del documento: ea2a104f84cd60dfe4042b363662cbe3e484ac74.


## 2026-12-01 — LNG-011B.23, generador de matriz de captación 30 × variantes × 14 familias

Se añadieron scripts/create-own-language-intake-plan.mjs, tests/create-own-language-intake-plan.test.mjs, docs/OWN_LANGUAGE_INTAKE_MATRIX.md y el comando plan:own-data en package.json. El generador expande los 30 manifiestos a una fila por variante BCP 47 × cada una de las 14 familias oficiales, identifica pares no declarados y recursos con revisión pendiente/aprobada, y deja explícito que no verifica integridad, derechos ni calidad ni reclama adquisición. La ruta de salida opcional se limita a la carpeta 1/ y no sobrescribe archivos. No descarga, genera ni modifica corpus o manifiestos.

**Validación:** pruebas añadidas; ejecución local/CI de esta entrega todavía no confirmada. No declarar la matriz validada hasta que CI la ejecute. **Datos reales nuevos recibidos: 0; paquetes completos acreditados: 0/30; G-DATA-30 BLOQUEADA.**


## Evidencia CI — LNG-011B.23 (workflow 46704105645)

Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46704105645 — commit probado `7d805bb15aec49af6a67ef5c26741a6fe7b3c47d`.

El type-check/build de Área 1 pasó. Los tres tests iniciales del generador de matriz pasaron (casos 324–326). La suite global de Área 1 quedó 1008/1011 por tres fallos ya identificados en verificaciones CLDR/UCD no relacionadas con este generador: hashes de XML suplementarios, conteo UCD 29 frente a 28 y digest placeholder de `auxiliary/LineBreakTest.txt`. Área 2 build/tests pasó (893/893); auditoría QA asistida 30 idiomas/97 variantes pasó, pero esos datos siguen clasificados como borradores IA no empíricos y no elegibles para G-DATA-30. Área 3 no compiló; pruebas de Área 3 e integración cruzada omitidas. CI global FAILURE.

Después de ese workflow se añadió un cuarto test de integración de datos reales del repositorio para comprobar exactamente 97 variantes y 1358 pares; queda pendiente de CI. No se afirma que haya sido ejecutado aún.


## Evidencia CI actualizada — LNG-011B.23 (workflow 46704368900)

Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46704368900 — commit de prueba `83cfb3bca1c30c60dd6bf16f3866f4efd4de1acd`.

Área 1 type-check/build: PASS. Los cuatro tests del generador de matriz pasan (casos 324–327), incluido el test que lee los manifiestos reales y comprueba 97 variantes y 1358 pares familia-variante. Suite completa de Área 1: 1009/1012; los tres fallos siguen limitados a verificaciones preexistentes CLDR/UCD: hashes de XML suplementarios, conteo UCD 29 vs 28 y digest placeholder de `auxiliary/LineBreakTest.txt`. Área 2 build/tests: PASS (893/893); auditoría del paquete QA asistido 30/97: PASS, con autoría IA y estado no empírico explícitos. Área 3 build: FAILURE; tests de Área 3 e integración cruzada omitidos. CI global: FAILURE.

La nueva herramienta está validada por compilación y sus cuatro pruebas; el estado de CI global no está verde. G-DATA-30 sigue bloqueada: la matriz no crea datos y no convierte QA sintético en adquisición.


## 2026-12-01 — LNG-011B.24: léxico base candidato para 67 variantes

Se incorporó un generador reproducible (`scripts/create-own-regional-lexicon-draft.mjs`), tests, comandos npm y un lote original de 1.072 registros (16 conceptos × 67 variantes no-base), basado únicamente en los recursos internos `own-core-lexicon-0.1.0.jsonl` de los 30 idiomas. Publicación: `data/own-language-packs/drafts/lexicon-regional-67-v0.1.0/` con dos archivos JSONL y registro SHA-256. Los registros usan IDs por variante y conservan los estados de borrador asistido y revisión pendiente. No se infieren regionalismos: el registro declara `regionalFormDifferenceClaimed=false`, `not-empirical-corpus` y `packageIntegration=false`.

**Integridad publicada:** parte 1: 672 filas, 269.391 bytes, SHA-256 `051e89383aaed3e2e1bdc3e569a89ef042024b29762dfcf7ab5bacf4e793da0b`; parte 2: 400 filas, 160.365 bytes, SHA-256 `368f5f4d3bdf75c56a0a1b951b19df3b4c070bf673005dad721fc8157874fd97`. Tests comprueban 67 tags, 1.072 filas, 16 conceptos por tag, validación por variante y correspondencia byte por byte con los archivos publicados. La suite CI inicial detectó que el fixture de test usaba códigos inválidos; se corrigió a los 30 códigos oficiales. Validación del commit corregido y de los archivos publicados: pendiente del workflow actual.

No se modifican manifiestos activos ni contadores oficiales. Son borradores de contenido original asistido, no corpus humano ni gold. G-DATA-30 sigue BLOQUEADA.


## 2026-12-01 — LNG-011B.25: baselines de puntuación/tipografía en 62 variantes

Se creó `scripts/create-regional-punctuation-draft.mjs`, tests y comandos, y se publicaron 372 registros JSONL derivados de las seis muestras propias del idioma base para 62 variantes no-base compatibles. La colección excluye cinco variantes chinas de escritura tradicional porque la fuente es Hans/simplificada; no se reutiliza contenido en escritura inadecuada. Cada muestra permanece `assistant-generated-original-sample`, revisión nativa pendiente, derechos pendientes, no empírica, baseline compartida, sin afirmar diferencias regionales y sin integración al paquete.

**Archivos e integridad:** `samples-part-01.jsonl`: 37 variantes, 222 muestras, 233.854 bytes, SHA-256 `38e001bc97a8e1d1be0f69941537b29ffb1cd8cb87fd83180ae8045c7237a1f3`; `samples-part-02.jsonl`: 25 variantes, 150 muestras, 164.048 bytes, SHA-256 `50b60a93e1c873e1d27268c17b524b1aab3cb7f5d113d306185e6be2e54b17f4`. Total 62 variantes, 372 muestras y 397.902 bytes. Se añadió test de generación/contrato por variante, otro de cobertura contra manifiestos y una comparación completa de archivos publicados/registro/hashes. Validación CI de esta última prueba pendiente.

No se han modificado manifiestos activos ni contadores G-DATA-30. Los 372 registros no son evidencia humana empírica ni normas regionales revisadas.


## 2026-12-01 — LNG-011B.26: suplemento Hant de puntuación/tipografía

Para resolver la exclusión por escritura del lote Hans se creó un conjunto separado de seis muestras originales para cada una de las cinco etiquetas Hant/TW/HK: 30 filas en total. Los textos se escribieron directamente en caracteres tradicionales y se cubren los seis tipos del contrato. Se mantienen como borrador IA, no empírico, pendiente de revisión lingüística nativa y derechos; sin afirmaciones de diferencias normativas entre regiones y sin integración a manifiestos.

**Integridad:** `samples.jsonl`, 22.489 bytes UTF-8, SHA-256 `fe8d4ea442c709a3682c2d863785b45c06d6845953600d4d36712c1030ccadae`. Se añadieron generador, pruebas por variante y prueba byte a byte del registro/archivo. La primera ejecución detectó un digest incorrecto, corregido en el índice con el valor calculado por CI/Node; la ejecución del commit corregido queda pendiente. Con el suplemento Hant, la cobertura candidata combinada de puntuación/tipografía asciende a 67 variantes y 402 muestras (372 + 30), pero las 402 siguen sin estatus humano/empírico.


## Evidencia CI — cierre LNG-011B.25 / LNG-011B.26 (workflow 46709093229)

Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46709093229 — HEAD probado `cdc67c491439b945019fab94f245c37d93eee72c`.

Área 1 compilación/type-check: PASS. La suite ejecutó 1.023 pruebas: 1.020 PASS y 3 FAIL. Las pruebas nuevas de puntuación regional pasaron: la generación y cobertura por las 62 variantes compatibles; reproducción byte a byte de los dos JSONL y registro; y suplemento Hant: seis muestras para cada una de las cinco variantes, validación de las 30 muestras contra el contrato y comparación del archivo publicado/registro/SHA-256 (tests 990–992). Los hashes del lote regional y del suplemento Hant quedan comprobados por CI.

Los tres fallos restantes de Área 1 son verificaciones previas CLDR/UCD: SHA de XML suplementarios, expectativa del manifiesto UCD (29 frente a 28) y digest del archivo auxiliar `LineBreakTest.txt`. No pertenecen a los nuevos lotes de puntuación.

Área 2: 898/898 PASS y auditoría de material de QA IA 30 idiomas/97 variantes PASS, con clasificación no empírica conservada. Área 3: build PASS y 1248/1248 PASS. Integración cruzada: 21/21 PASS. La ejecución global quedó FAILURE únicamente por las tres pruebas de Área 1 ya indicadas.

Los 402 registros de puntuación/tipografía (372 para 62 variantes + 30 Hant) siguen siendo borradores originales asistidos, con revisión humana y derechos pendientes; no son corpus empírico ni están integrados en los paquetes activos. G-DATA-30 no cambia.


## 2026-12-01 — LNG-011B.27: sondas de segmentación de palabras para 97 variantes

Se incorporó `scripts/create-own-word-segmentation-draft.mjs`, sus pruebas, comandos npm y un lote de 194 sondas candidatas (dos por cada uno de los 97 tags de los 30 idiomas). El lote conserva spans de palabra y segmentos con offsets UTF-16; separa unidades con espacios y propuestas sin espacios para zh/ja/th. Chino Hans y Hant usan textos distintos. Cada etiqueta regional hereda una baseline de idioma base sin afirmar variación dialectal.

Todos los registros quedan como `assistant-generated-original-draft`, `pending-native-speaker-review`, `not-gold`, `not-empirical-corpus`, `humanAdjudicationRequired=true` y `packageIntegration=false`. Los límites son propuestas, no gold. No se actualizan manifiestos activos ni G-DATA-30. La suite CI de esta entrega aún debe comprobar generación, reconstrucción y hash/bytes del archivo publicado.


## Evidencia CI — LNG-011B.27 (workflow 46711157937)

Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46711157937 — HEAD `507e44fc2e4c3736324e9f4090349e8a8faa9049`.

Área 1 build/type-check: PASS. Suite: 1.027 pruebas, 1.024 PASS y 3 FAIL. Las cuatro pruebas de segmentación de palabras pasaron: expansión de 97 variantes/194 muestras; reconstrucción de texto y offsets UTF-16; rechazo de manipulación de límites/promoción a gold; reproducción exacta de JSONL, registro y SHA-256. Se corrigió el digest del índice desde la huella calculada manualmente errónea al valor `ebaff336388505c68556fec29c3bdfc2bdd7d1f9d42d0dea9dacb5be278736b0` verificado por Node/CI; el archivo de muestras no se modificó.

Los tres fallos restantes son anteriores e independientes: hashes de XML suplementarios CLDR; número de descriptores UCD esperado 28 frente a 29; hash placeholder de `auxiliary/LineBreakTest.txt`. Área 2: 898/898 PASS y auditoría IA 30/97 PASS; Área 3: build PASS y 1259/1259 PASS; integración cruzada 21/21 PASS. CI global FAILURE únicamente por los tres checks CLDR/UCD de Área 1.

La colección de palabras sigue siendo borrador asistido no empírico, no gold y con revisión humana pendiente. Los manifiestos activos permanecen sin cambios y G-DATA-30 sigue bloqueada.


## 2026-12-01 — LNG-011B.28: sondas candidatas de segmentación de oraciones para 97 variantes

Se añadieron `scripts/create-own-sentence-segmentation-draft.mjs`, `tests/own-sentence-segmentation-drafts.test.mjs`, comandos npm y documentación. Se publicó un lote original asistido de 194 muestras (dos por cada uno de los 97 tags) con 388 spans propuestos. Cada muestra conserva los segmentos `sentence` y los separadores, con offsets UTF-16 contiguos y texto reconstruible. Chino Hans/Hant se separa en el campo `writingSystem`, manteniendo `Hani` como script Unicode; RTL está marcado para ar/ur/fa/he; las fronteras tailandesas quedan explícitamente como candidatas con revisión pendiente.

La colección sigue en `drafts/`: no gold, no empírica, pendiente de revisión nativa/adjudicación, `packageIntegration=false` y `gData30Effect=none`. No se modifican manifiestos activos. Prueba estructural y comparación byte a byte de los datos publicados pendientes de CI.


## Evidencia CI — LNG-011B.28 corregida (workflow 46713702008)

Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46713702008 — HEAD `64d9641f3ffb66d722dfa66bd3c45b64484fd741`.

Área 1 type-check/build: PASS. Suite: 1.032 pruebas, 1.029 PASS y 3 FAIL. Las cinco pruebas nuevas de `sentence-segmentation` pasaron (tests 829–833): cobertura de 97 variantes/194 muestras/388 spans; reconstrucción y offsets UTF-16; distinción Hans/Hant y revisión de Thai; rechazo de offsets alterados/promoción a gold; reproducción del JSONL y del registro desde los manifiestos. Se corrigió el test de reproducibilidad para separar JSONL por el carácter LF real y comparar registros JSON (no el orden de las propiedades); la reproducción pasó.

Los tres fallos restantes de Área 1 son los checks CLDR/UCD ya conocidos: hashes de XML suplementarios; conteo esperado UCD 28 frente a 29; y digest de `auxiliary/LineBreakTest.txt`. Área 2: 909/909 PASS; auditoría QA IA 30/97 PASS con estado no empírico conservado. Área 3: build PASS y 1272/1272 PASS. Integración cruzada: 21/21 PASS. CI global FAILURE solamente por los tres checks CLDR/UCD de Área 1.

La familia sentence-segmentation queda con 97/97 variantes candidatas, 194 muestras y 388 spans, pero todos siguen siendo borradores IA no empíricos, no gold, pendientes de revisión humana/adjudicación y sin integración. G-DATA-30 no cambia.


## 2026-12-01 — LNG-011B.29: expediente de revisión humana doble y adjudicación

Se implementó `scripts/sentence-segmentation-review-intake.mjs`, sus pruebas y comandos npm para preparar 194 expedientes ligados al SHA-256 exacto del texto fuente, con dos espacios vacíos de revisión y formato de adjudicación separado. El auditor exige dos referencias de revisor diferentes, evidencia de competencia, declaración de independencia, timestamp UTC, decisión y spans UTF-16 que reconstruyan el texto. Un desacuerdo pasa a `adjudication-required` y necesita un adjudicador distinto, con razón/evidencia. Se rechazan hashes obsoletos, referencias tipo placeholder, duplicados, offsets solapados o dentro de pares sustitutos y rutas fuera de 1/.

El proceso solo informa consenso/adjudicación pendientes de aceptación del proyecto; fuerza `approvedGoldCount=0`, `packageIntegration=false` y `gData30Effect=none`. No se han recibido revisiones humanas en este lote y no hay datos nuevos promovidos. CI de esta implementación pendiente.


## 2026-12-01 — publicación de LNG-011B.29

Se publicó el kit vacío de revisión humana para `sentence-segmentation`: `data/own-language-packs/drafts/sentence-segmentation-review-kit-v0.1.0/` contiene 194 expedientes (2 slots por muestra), hash del texto fuente por `sampleId`, metadatos de UTF-8/UTF-16 y referencias de la propuesta. El registro de kit fija 30 idiomas, 97 variantes y 388 slots de revisión en total. No contiene respuestas humanas: `humanReviewsReceived=0`, `approvedGoldCount=0`, `packageIntegration=false` y `gData30Effect=none`.

El generador es idempotente: si ambos archivos existen y coinciden, los verifica; si alguno difiere, se detiene en vez de sobrescribir. Se agregó una prueba de reproducción que compara JSONL, registro, longitudes y SHA-256 con la fuente actual. La aceptación de este kit y del auditor queda sujeta al CI que ejecuta la nueva suite.


## 2026-12-01 — LNG-011B.30: lote base de sondas originales de grafemas

**Objetivo:** añadir la familia candidata grapheme-segmentation a los 30 códigos base, sin incorporar contenido de terceros ni promover borradores a datos aprobados.

**Archivos creados:**
- `data/own-language-packs/drafts/grapheme-segmentation-base-30-v0.1.0/samples.jsonl`
- `data/own-language-packs/drafts/grapheme-segmentation-base-30-v0.1.0/registry.json`
- `scripts/verify-own-grapheme-segmentation-base-drafts.mjs`
- `tests/own-grapheme-segmentation-base-drafts.test.mjs`
- `docs/OWN_ORIGINAL_GRAPHEME_SEGMENTATION_30.md`

**Archivos actualizados:** `package.json` (comando `verify:base-grapheme-drafts`), `ESTADO_Y_PROGRESO.md` y esta bitácora.

**Implementación:** 180 filas, seis clases por cada código base; reconstrucción de texto por clusters; offsets UTF-16; SHA-256 total y por idioma. El material está clasificado como borrador original asistido, pendiente de revisión competente, no gold, no empírico y fuera de los manifiestos activos.

**Pruebas añadidas:** lote completo, reconstrucción/offsets, rechazo de offsets alterados y rechazo de lote incompleto. **Ejecución:** pendiente de CI; no se afirma que las pruebas hayan pasado antes del resultado del workflow.

**Resultado de adquisición:** 0 corpus humanos nuevos; 0 revisiones humanas nuevas; 0 gold; 0 paquetes READY_OFFLINE nuevos; G-DATA-30 BLOQUEADA. El lote no cambia el 0/30 de paquetes completos.

**Siguiente paso:** continuar adquisición original y trazabilidad sin fingir procedencia humana ni aprobación lingüística; mantener la primera prioridad en los datos, no en interpretación.


## Evidencia CI — LNG-011B.30 (2026-12-01)

Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46719198431 — commit `3babf36541379f9e4270f3abc96037519578ce1d`.

Type-check/build de las tres áreas: PASS. Área 1 ejecutó 1.043 pruebas: 1.039 PASS y 4 FAIL preexistentes ajenos a la nueva entrega: snapshot CLDR (`attributeValueValidity.xml`, SHA divergente); kit previo de revisión de oraciones (los hashes `sourceTextSha256` guardados no coinciden con las muestras de origen actuales); UCD (29 archivos frente a expectativa 28); y digest cero placeholder de `auxiliary/LineBreakTest.txt`. Las cuatro pruebas de este lote (tests 810–813) PASSED. Área 2 920/920 PASS; auditoría de QA asistido 30/97 PASS; Área 3 1312/1312 PASS; integración 21/21 PASS. Resultado global: FAILURE por los cuatro fallos de Área 1 indicados.

No se tocaron los snapshots externos ni se promovieron borradores a corpus. El SHA-256 global de las 180 sondas es `59fb2251b9a39684bc756b19b5cf994f0f0d91ea5d725431c3695aeaa76e5262`. El lote sigue no empírico, no gold, fuera de manifiestos y sin efecto en G-DATA-30 (0/30 READY_OFFLINE).


## 2026-12-01 — LNG-011B.31: sincronización del kit de revisión de oraciones

El workflow 46719198431 detectó que los `sourceTextSha256` del kit de revisión correspondían a la versión anterior de las muestras. El directorio del kit contenía únicamente `registry.json` y `review-templates.jsonl`, sin respuestas humanas ni adjudicaciones. Se regeneraron las 194 plantillas y 388 slots vacíos contra el JSONL y registro vigentes (97 variantes); se actualizaron hashes del texto, del archivo fuente, del registro fuente y del JSONL. El archivo nuevo tiene 248.769 bytes y SHA-256 `af0126042a5cb2888de246559a92f080717f3072a32e56cf7f979e29d7cffce1`.

No se promovió ninguna muestra ni se modificaron manifiestos activos. 0 revisiones humanas; 0 gold; G-DATA-30 BLOQUEADA. La prueba de reproducibilidad se debe confirmar en CI posterior a la actualización.


## LNG-011B.32 — kit de revisión doble de word-segmentation (2026-12-01)

Se añadió `scripts/word-segmentation-review-intake.mjs`, con generación idempotente de 194 expedientes (dos slots por cada una de las 97 variantes) y auditoría de respuestas humanas. Cada revisión queda vinculada al SHA-256 del texto fuente y utiliza spans UTF-16. Las decisiones aceptadas, corregidas o rechazadas exigen referencias reales de competencia/evidencia y declaración de independencia; los desacuerdos exigen un tercer adjudicador distinto. El auditor rechaza hashes obsoletos, duplicados, campos extra, offsets que corten pares sustitutos o dejen letras/números sin clasificar, rutas fuera de `1/` y adjudicaciones no procedentes.

Se publicaron el kit vacío (`review-templates.jsonl` + `registry.json`), siete pruebas, comandos npm y documentación. El kit contiene 194 plantillas y 388 slots; revisiones humanas recibidas: 0; gold aprobado: 0; integración en paquetes: false; G-DATA-30 sin efecto. No se modificaron manifiestos ni se añadió contenido de terceros.

La guía se sincroniza: word-segmentation y sentence-segmentation ya tienen sondas candidatas publicadas. B32 prepara la revisión humana de la primera. Permanecen 60/1.358 pares declarados/integridad verificada, 0 pares con revisión aprobada, 1.298 pares sin recurso y 0/30 paquetes READY_OFFLINE. Próximas brechas: morphology, syntax, names-transliteration y corpus humanos originales/gold; ninguna debe contarse como resuelta por borradores de IA.



## 2026-12-01 — revisión profunda de continuidad y prioridad de contenido

Se identificaron órdenes históricas contradictorias que llevaban cada continuación a auditar treebanks, construir herramientas, generar kits o esperar corpus humanos. También se corrigió la afirmación obsoleta de que los 30 manifiestos estaban vacíos: cada uno tiene tres recursos activos en el tag base, todos con revisión pendiente.

Se crea docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md como mandato único y se sincronizan instrucciones, guía, prioridad, plan, estado, README y documentos de captación. El plan de corpus humano queda delimitado a su vía de recepción/aprobación y ya no suspende la creación interna AUT-DATA-30.

**Instrucción para cada sesión:** producir contenido lingüístico nuevo en archivos de datos. Primera tanda pendiente: cuatro textos nuevos en cada uno de los 30 idiomas base (120 registros); después, material específico para las 67 variantes y datos de morfología/sintaxis, léxico, nombres/transliteración, narrativa y diálogo. No contar kits vacíos ni scripts como avances de idioma.

**Honestidad de métricas:** un borrador original asistido es contenido propio efectivamente producido; no equivale a corpus humano, gold ni paquete aprobado. Baseline: 60/1.358 pares íntegros, 0 aprobados, 1.298 faltantes y 0/30 READY_OFFLINE. Este commit es documental: no añade textos ni recursos de datos.


## 2026-12-01 — Reparto operativo confirmado: Fase 1 RUNTIME-30

- Se reasignó la prioridad de Carpeta 1 a procesamiento real e integrado de los 30 idiomas.
- Se creó `RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md` y el índice `INDICE_OPERATIVO.md`.
- La adquisición de escritos pasa a Carpeta 2; la comprensión pasa a Carpeta 3.
- El trabajo histórico de producción de corpus dentro de esta carpeta queda como antecedente y no desplaza RUNTIME-30.
- Estado inicial de aceptación: 0/30 RUNTIME-30; los recursos presentes y las 90 muestras sintéticas no acreditan runtime completo.
- No se movió código en esta tanda; la implementación permanece en sus ubicaciones actuales hasta que se validen dependencias y CI.


## 2026-12-01 — RUNTIME-30: prueba integrada de los 30 idiomas en el pipeline principal

**Objetivo:** sustituir la verificación parcial/dispersa por una prueba reproducible que compruebe el recorrido real de cada idioma desde la lectura hasta la segmentación del documento canónico.

**Cambio:** se creó `tests/runtime-30-integration.test.mjs` (30 casos por idioma + control de catálogo). Cada caso utiliza una muestra sintética original, construye un documento TXT y su modelo canónico mediante APIs públicas; ejecuta perfil Unicode de escritura/dirección; luego prueba grafema, palabra y oración. En total son 90 recorridos de segmentación. Se comprueban script/dirección, locale sin fallback, reconstrucción literal, spans contiguos, offsets UTF-16, correspondencia del fragmento con el original y cobertura sin omisiones.

**Archivos:** `1/tests/runtime-30-integration.test.mjs`. No se cambiaron los contratos de otras áreas ni se modificó contenido fuera de `1/`.

**Validación:** commit `d776f4afbbf6dc7c89b7e0c0c47d6e4eb9b29949`; [workflow Cross-area contract integration #4279](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46772163478) completado con `success`. Typecheck/build de Área 1: success. Suite completa de Área 1 mediante `npm test --prefix 1`: success. Workflow completo: typecheck/build, suites de Áreas 1/2/3 y paso de integración cruzada, todos success.

**Resultado medible:** 30/30 idiomas base con smoke test técnico aprobado en el runtime Node 22 del CI; 3 granularidades por idioma. El resultado no acredita precisión lingüística gold, corpus humano, detección de idioma, variantes regionales ni comprensión. `Intl.Segmenter` depende de ICU/CLDR del host. RUNTIME-30 no se declara cerrado.

**Próximo paso:** ampliar pruebas adversas y por variante, fortalecer operaciones específicas por idioma y documentar límites del runtime por plataforma sin elevar estados por inferencia.

## 2026-12-01 — RUNTIME-30: segunda cohorte de Unicode complejo y corrección validada

**Objetivo:** probar una segunda forma de entrada por cada idioma base con características de Unicode que pueden revelar cortes de grafema, pérdida de marcas o falsas asunciones direccionales.

**Cambio:** se amplió `1/tests/runtime-30-integration.test.mjs` con 30 muestras sintéticas originales adicionales. La cohorte comprende diacríticos combinantes, Han tradicional y puntuación CJK, vocalización árabe/hebreo, jamo coreano, mezcla Han/Hiragana/Katakana, escrituras índicas, ZWNJ persa, marcas tonales vietnamitas y escritura tailandesa sin espacios. Cada caso recorre grafema, palabra y oración sobre el documento canónico y comprueba reconstrucción exacta, offsets UTF-16 continuos, cobertura y locale.

**Incidencia de prueba encontrada:** la primera ejecución del lote informó 1 fallo en 1112 tests, únicamente porque el test esperaba `ltr` para una muestra japonesa que mezcla Han/Hiragana/Katakana. El perfil real devuelve `partially-determined` por letras no clasificadas. No se alteró el perfil para forzar una dirección; se corrigió la expectativa de QA para preservar la abstención. Commit de corrección: `f090ab1db59556424e55fa9f650c54fcc8a658ce`.

**Validación final:** [Cross-area contract integration #4306](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564) completado con `success` en el commit `f090ab1db59556424e55fa9f650c54fcc8a658ce`. Typecheck/build de las áreas 1, 2 y 3: success. Suite Área 1: **1112/1112**; Área 2: **932/932**; Área 3: **1372/1372**; integración real entre áreas: **22/22**. Auditoría de paquetes, verificación base 30/30 e ingestión local también success.

**Resultado medible:** dos muestras sintéticas por cada uno de los 30 idiomas base, 60 muestras y 180 recorridos de segmentación aprobados en Node 22 CI. No se promueve RUNTIME-30 integral: faltan variantes individuales, detección de idioma, gold/evaluación humana, cobertura lingüística y pruebas de otras plataformas. No se añadieron dependencias funcionales externas ni se modificaron carpetas 2/3.


## Nota de validación posterior — CI #4319 (snapshot documental)

El snapshot documental `20a13fbb23501a224e161330a32f867a14fd1dac` activó [Cross-area contract integration #4319](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46774137211), que concluyó `failure` por un error de sintaxis externo a Carpeta 1: `3/tests/character-motivation-goal-alignment-audit.test.mjs:73`, `SyntaxError: missing ) after argument list`. En ese workflow, Área 1 volvió a pasar **1112/1112**, Área 2 **932/932** y la integración cruzada **22/22**; Área 3 registró **1375/1376** y un fallo de carga del módulo. No se modificó ninguna ruta fuera de `1/` para corregirlo.

La validación integral verde del commit de código [`f090ab1db59556424e55fa9f650c54fcc8a658ce`](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564) sigue siendo evidencia válida para el runtime y las pruebas de Área 1 (workflow #4306 `success`). La CI posterior #4319 no debe presentarse como verde ni atribuirse al cambio de Carpeta 1. El estado global de `main` queda pendiente de que Área 3 repare y vuelva a validar ese test.

## 2026-12-02 — LNG-003A.1: marcadores por subcadena para chino, japonés, tailandés y tamil

**Objetivo:** evitar que el recolector LNG-003A dependa exclusivamente de tokens separados por espacios. La limitación era visible en `zh`, `ja` y `th`; se añadió además evidencia interna para formas aglutinadas del tamil (`ta`), sin afirmar que sea un idioma sin espacios.

**Implementación:** `src/language-evidence-candidates.ts` sube a esquema 1.1.0 y añade listas propias de subcadenas para los cuatro idiomas. El comparador normaliza temporalmente secuencias base+marcas y conserva un mapa a los rangos UTF-16 originales. Los spans nuevos declaran `matchKind: "substring"`, `normalizedToken`, el texto literal y offsets absolutos. `evidenceKinds` separa `substring-marker` de `lexical-marker`; el contador `substringMarkerOccurrences` se propaga a LNG-003E por oración y en la cobertura global. La salida permanece `und`, sin probabilidad ni asignación.

**Pruebas:** se añadieron fixtures propios para zh/ja/th/ta en `tests/language-evidence-candidates.test.mjs` y `tests/language-evidence-sentence-segmentation.test.mjs`. Verifican los marcadores configurados, abstención `und`, fragmentos literales y spans UTF-16 absolutos. No se miden límites de palabra ni se interpreta el marcador como token gold.

**Correcciones de CI:** el primer typecheck señaló que la unión interna `evidenceKinds` no incluía `substring-marker`; se corrigió en commit `e1e183e629cbcc8f7942887cf6a102c7e72e17b9`. La siguiente suite encontró un fixture japonés que no contenía `して` y una aserción de versión de esquema desactualizada; se corrigieron el texto de QA y la expectativa 1.1.0 en commit `388f7c5d120e073baeeb8ed561038295bbf8c325`, sin eliminar validaciones.

**Validación final:** [Cross-area contract integration #4348](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46775863308) terminó `success`. Typecheck/build de las áreas 1/2/3: success. Área 1 **1114/1114**, Área 2 **932/932**, Área 3 **1390/1390**, integración real **23/23**. Auditoría de paquetes, verificación de muestras base e ingestión local de recursos: success.

**Límites:** los marcadores son heurísticos y pueden coincidir con subcadenas compartidas. No constituyen léxico completo, segmentación de palabras, detección de idioma o variante, ni confianza calibrada. No ascienden LANG-02 ni los estados de aceptación de RUNTIME-30; requieren corpus representativo y evaluación específica de precisión/recall. No se añadieron paquetes funcionales externos ni se modificaron archivos fuera de `1/`.


## 2026-12-02 — LNG-003F.1: búsqueda de caracteres contrastivos Han

**Brecha:** LNG-003F solo evaluaba seis tags regionales latinos; el catálogo aceptaba `zh-Hans` y `zh-Hant`, pero el recolector no exponía evidencia para esas formas ortográficas.

**Cambio:** se añadieron quince caracteres contrastivos por forma, escaneados por punto de código dentro de cada secuencia de letras. La operación conserva el rango literal UTF-16 de cada carácter, cuenta ocurrencias y marcadores distintos, y usa el mismo límite de spans/candidatos ya existente. Los resultados mixtos mantienen ambos candidatos y `language.tag = und`.

**Pruebas añadidas:** simplificado con prefijo astral, tradicional, texto mixto simplificado/tradicional y texto Han sin marcadores evaluados. Se comprueba que los tags territoriales no se infieren.

**Documentación:** actualizados LANGUAGE_VARIANT_EVIDENCE.md, MATRIZ_COBERTURA_30_IDIOMAS.md, ESTADO_FASE_1_30_IDIOMAS.md, RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md y PLAN_DE_TRABAJO.md.

**Validación al registrar:** no se pudo clonar el repo desde este entorno por falta de resolución DNS hacia github.com; por tanto no se afirma ejecución local. El cambio se publica para validación obligatoria en CI. No hay cambios fuera de `1/`, ni nuevas dependencias ni promoción de LANG-02/RUNTIME-30.


## 2026-12-02 — Corrección LNG-003F.1a tras type-check

La primera CI del avance chino no llegó a la suite: TypeScript detectó que el mapa `VARIANT_BASE_LANGUAGE` en `language-corpus-evaluation.ts` seguía enumerando seis tags y no incluía los nuevos `zh-Hans` y `zh-Hant`. La tabla quedó sincronizada con la unión pública y se incorporó una regresión que mide recuperación gold 2/2 para ambas formas.

En revisión se añadió otra salvaguarda: caracteres Han presentes en texto japonés o coreano no deben producir evidencia de variante china cuando el bloque también contiene Hira, Kana o Hang. El recolector inhibe esos marcadores en dichos bloques mixtos y las pruebas cubren ambos casos. La CI inicial queda registrada como FAILURE por type-check; la corrección requiere nueva CI y no se declara validada hasta su resultado.


## 2026-12-02 — LNG-003G.1b: corrección del SHA-256 de origen en prueba multirregistro

**Incidencia CI #46779596105:** Área 1 ejecutó 1.123 pruebas; 1.122 pasaron. El único fallo estuvo en el escenario nuevo gold chino: el fixture construía dos documentos fuente diferentes con el mismo `contentSha256` heredado del helper, por lo que el validador devolvía rechazo del manifiesto antes de evaluar las variantes.

**Corrección:** el registro `zh-hans-01` usa un digest sintético `b…b` y `zh-hant-01` usa `c…c`; se mantienen dos referencias fuente y los SHA-256 canónicos calculados sobre sus textos. No se cambia ni debilita la regla de integridad del manifiesto.

**Estado:** código fuente y typecheck/build de Área 1 aprobados; la regresión no pasó en la primera ejecución por el fixture. Se publica la corrección y se requiere nueva CI para confirmar suite e integración.


## 2026-12-01 — CONTENIDO-30.2: lote de 120 textos en los 30 idiomas

**Objetivo:** ampliar material lingüístico propio, no crear fixtures para un algoritmo ni ampliar la lista cerrada de códigos base.

**Contenido:** 120 filas JSONL nuevas, cuatro por idioma (en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta). Cada grupo aporta descripción, micro-narración, instrucciones procedimentales y diálogo de varios turnos. IDs `{code}-004`–`{code}-007`; no se modifican los 90 IDs anteriores. Total acumulado: 210 borradores.

**Originalidad y estado:** textos compuestos directamente en cada lengua, sin traducción desde una lengua pivote y sin copiar fuentes externas. Autoría asistida declarada. Revisión por hablantes competentes pendiente; derechos y privacidad pendientes; cero gold y cero documentos de corpus empírico. Los manifiestos activos no se modifican.

**Archivos:** nuevo JSONL, verificador, pruebas y ficha `docs/OWN_ORIGINAL_LANGUAGE_CONTENT_BATCH_120.md`; se añade `verify:content-batch-120` a `package.json` y se actualiza el inventario `data/own-language-packs/README.md`.

**Validación:** verificador preparado para comprobar UTF-8 fatal, 120 filas, 30 idiomas, cuatro muestras/clases por idioma, IDs nuevos, escritura Unicode, dirección, estado de revisión, byteLength y SHA-256. Resultado de ejecución/CI pendiente de la ejecución automatizada; no se afirma aún PASS.

**Límite:** contenido original de borrador no equivale a aprobación lingüística, corpus humano, gold, paquete READY_OFFLINE ni aceptación RUNTIME-30.

## 2026-12-01 — CONTENIDO-30.2: corrección de longitud detectada en CI

La primera ejecución de la suite informó fallo en Área 1. La inspección del archivo localizó seis textos por debajo del mínimo del validador (70 unidades UTF-16): `zh-004`, `zh-005`, `zh-006`, `zh-007`, `ja-004` y `ja-005`. Se enriquecieron esos textos en chino y japonés; no se redujo el límite ni se alteraron los IDs, clases, tag, script o estados de revisión. La comprobación estructural posterior confirma 120 filas, 30 idiomas, cuatro clases por idioma, y mínimo 73 unidades. La nueva CI del commit de corrección queda pendiente hasta su conclusión.


## 2026-12-02 — cierre CONTENIDO-30.2 y resultado CI

**Commit de contenido corregido:** `3de83f85ae96253b770e4d17ef1fbfa6a13d091d`.  
**CI:** [Cross-area contract integration #46781343951](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46781343951).

El verificador del lote y las pruebas nuevas quedaron incluidos en la suite de Área 1, que terminó **1127/1127 PASS**. Type-check/build de las tres áreas: PASS; Área 2: **936/936 PASS**; auditoría QA de 30 idiomas/97 variantes: PASS; integración real 1→2→3: **23/23 PASS**.

La conclusión global fue FAILURE exclusivamente por el test de Área 3 `3/tests/narrative-temporal-relation-candidates.test.mjs:59`: el detector de simultaneidad no recuperó el marcador esperado para ruso (`ru`, 0 en lugar de 1), con suite Área 3 **1412/1413**. El fallo no afecta la compilación, suite de Área 1 ni prueba de integración del lote. No se cambia ningún archivo fuera de `1/`.

**Resultado de contenido:** 120 textos nuevos, 4 por cada lengua base; 210 sumados al lote anterior; no hay colisiones de ID ni texto literal repetido entre ambos lotes. Seis registros cortos se enriquecieron antes de la CI final, manteniendo el umbral de 70; la longitud mínima final es 73. Todos los registros siguen como borradores asistidos, con revisión nativa y derechos/privacidad pendientes.


## 2026-12-02 — CONTEXTUAL-LEXICON-180: 180 entradas originales adicionales

**Producción:** seis conceptos × 30 idiomas base = 180 registros JSONL. Cada entrada tiene lema, clase gramatical, definición contextual y ejemplo de uso redactados directamente en su idioma. Conceptos: brújula, farol portátil, huella de pie, bisagra, ondulación del agua y susurrar. La entrada japonesa de brújula se amplió para incluir la forma de uso コンパス y conservar evidencia de los tres scripts declarados (Hani/Hira/Kana).

**Control de duplicación:** se inspeccionaron los recursos léxicos previos v0.1.0 y v0.2.0 activos y v0.3.0 en borrador. El verificador compara por idioma IDs, conceptId y lemas normalizados; los seis conceptId son nuevos. No se activa el lote en manifest.resources porque Área 2 aún fija el contrato 48 filas/2 recursos por idioma.

**Procedencia:** textos y definiciones asistidos y compuestos para el proyecto; sin datasets externos. Revisión nativa, derechos y privacidad pendientes; no corpus humano ni gold.

**Archivos:** `data/own-language-packs/drafts/own-contextual-lexicon-6x30-v0.1.0.jsonl`, `scripts/verify-own-contextual-lexicon-180.mjs`, `tests/own-contextual-lexicon-180.test.mjs`, `docs/OWN_ORIGINAL_CONTEXTUAL_LEXICON_180.md`; comando `verify:contextual-lexicon-180`. Validación CI pendiente.


## 2026-12-02 — cierre de CI para CONTEXTUAL-LEXICON-180

Workflow [#46782440924](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46782440924), commit probado `e804563974d6b01ef17fd0f39165595ef867bbab`.

**PASS:** type-check/build de las tres áreas; Área 1 **1131/1131**, Área 2 **936/936**, auditoría QA 30 idiomas/97 variantes e integración real **23/23**. Los cuatro tests del nuevo léxico contextual quedaron dentro de la suite aprobada de Área 1. El verificador compara cada idioma con los recursos léxicos activos v0.1/v0.2 y el borrador v0.3, detectando cualquier colisión de ID, concepto o lema.

**Fallo global ajeno:** Área 3 **1412/1413**; `3/tests/narrative-temporal-relation-candidates.test.mjs:59`, simultaneidad hindi (`hi`, esperado 1, observado 0). El workflow completo queda FAILURE; no se declara todo el repositorio verde ni se modifica Área 3.

**Entrega registrada:** 180 entradas nuevas en 30 idiomas, seis conceptos no existentes por idioma, definición contextual y oración de ejemplo directamente en cada lengua. Borrador aislado, sin integración activa ni cambio de READY_OFFLINE/G-DATA-30; revisión nativa, derechos y privacidad pendientes.

## 2026-12-01 — OWN-MORPH-SYNTAX-120

**Objetivo:** ampliar directamente los datos originales de los 30 idiomas base con material de morfología y sintaxis, sin importar corpus ni recursos de terceros.

**Entrega de datos:** `data/own-language-packs/drafts/own-original-morphology-syntax-120-v0.1.0.jsonl`; 120 registros nuevos, 4 por idioma. Se incluyen paradigma flexivo o estrategia analítica de número, derivación/composición, cláusula declarativa simple y relación de subordinación. Los spans sintácticos incluyen offsets UTF-16 sobre la oración literal.

**Documentación actualizada:** `docs/OWN_ORIGINAL_MORPHOLOGY_SYNTAX_120.md`, `data/own-language-packs/drafts/README.md`, `INSTRUCCIONES_IA.md`, `README.md`, `INDICE_OPERATIVO.md` y `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`; se actualiza también este estado, esta bitácora y el plan de trabajo.

**Validaciones realizadas tras publicar:** el JSONL se recuperó desde GitHub `main` y se parsearon las 120 filas; 30/30 códigos, cuatro filas por código, 120 IDs únicos y cuatro clases por idioma. Se comprobaron los offsets de constituyentes, cláusulas y conectores contra el texto. Tamaño UTF-8: 149.031 bytes. SHA-256: `67e95ca682514d5edd7c9d1507f7642c01a650073693c0d3d6e9fe7f5fbde7ba`. Archivo publicado en el commit `0962a0379d953808bddd42531146f185790ad3df`; ficha publicada en `d981a24da3c863b0d18b1d965d032b65f8dda3a1`.

**No ejecutado:** typecheck, build y CI; no se modificó código de runtime. No se afirma que estas pruebas se hayan ejecutado.

**Límites:** es contenido original asistido por IA, con revisión lingüística nativa, derechos y privacidad aún pendientes. No constituye corpus empírico humano, gold ni recurso aprobado; queda fuera de manifiestos. No eleva RUNTIME-30, G-DATA-30 ni la cobertura de variantes regionales.

**Continuación:** crear contenido realmente diferenciado para las 67 variantes regionales (sin reutilizar textos base cambiando solo el tag) y continuar ampliando datos morfológicos/sintácticos por lengua.

## 2026-12-01 — OWN-REGIONAL-LEXICAL-67

**Objetivo:** aportar material lingüístico original específico para cada variante regional adicional del catálogo.

**Entrega:** 67 filas (una por cada uno de los 67 tags regionales), con lema, forma observada en contexto, glosa, categoría gramatical candidata, oración original y nota de alcance. Los textos se redactaron directamente en las lenguas objetivo. Los tags se contrastaron contra el lote regional anterior y cubren exactamente el mismo conjunto.

**Verificación:** 67 filas JSONL parseables; 67 tags únicos y coincidentes; 67 IDs únicos; 78.864 bytes UTF-8; trazabilidad de borrador asistido, revisión pendiente y no integración comprobada por fila.

**Archivos:** `data/own-language-packs/drafts/own-regional-lexical-variation-67-v0.1.0.jsonl`; `docs/OWN_REGIONAL_LEXICAL_VARIATION_67.md`; `data/own-language-packs/drafts/README.md`; `INSTRUCCIONES_IA.md`; `README.md`; `INDICE_OPERATIVO.md`; `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`; este estado y plan.

**Límites:** las diferencias regionales son candidatas. No se afirma exclusividad geográfica ni corrección normativa. Revisión por hablantes competentes, derechos y privacidad pendientes. No corpus empírico humano, no gold, no integración a manifiestos. No se ejecutó typecheck, build ni CI; solo se añadieron datos/documentación.

**Próximo lote:** diálogos y micro-narrativas originales por cada tag regional, seguido de paradigmas y sintaxis regionales cuando proceda.

## 2026-12-01 — OWN-REGIONAL-DIALOGUE-NARRATIVE-134

**Objetivo:** ampliar cada una de las 67 variantes regionales con contenido contextual nuevo, directamente redactado en su idioma/escritura.

**Entrega:** 67 registros JSONL, uno por tag, con diálogo original de dos turnos y micro-narrativa separada: 134 unidades textuales. IDs únicos por variante. Archivo `data/own-language-packs/drafts/own-regional-dialogue-micronarrative-67-v0.1.0.jsonl`.

**Validación posterior a publicación:** JSONL parseable; 67 filas, 67 tags exactos, 67 IDs únicos, 134 unidades; 89.970 bytes UTF-8. Se comprobó que cada fila incluye dos turnos, micro-narrativa, autoría de borrador original directo, translatedFrom null, externalTextCopied false, revisión pendiente y packageIntegration false.

**Documentación:** `docs/OWN_REGIONAL_DIALOGUE_MICRONARRATIVE_67.md`, `data/own-language-packs/drafts/README.md`, `INSTRUCCIONES_IA.md`, `README.md`, `INDICE_OPERATIVO.md`, `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`, estado y plan.

**Límites:** revisión competente nativa/regional, derechos y privacidad pendientes. No se presenta como corpus humano ni gold; no se afirma representatividad o norma regional. No se ejecutaron typecheck/build/CI por tratarse de datos y documentación.

**Próximo avance:** crear datos morfológicos/sintácticos candidatos específicos de variantes y ampliar contenido base en distintos registros.

## 2026-12-01 — OWN-REGIONAL-MORPH-SYNTAX-134

**Objetivo:** ampliar material morfológico y sintáctico candidato en las 67 variantes adicionales.

**Archivo de datos:** `data/own-language-packs/drafts/own-regional-morphology-syntax-134-v0.1.0.jsonl`. Se añadieron 134 registros: 67 paradigmas/estrategias morfológicas y 67 oraciones con subordinada, principal, nexo y relación candidata. Todas las filas mantienen tag regional exacto, autoría original asistida, revisión pendiente y no integración.

**Verificación post-publicación:** recuperación desde `main`; 134 filas JSONL válidas; 67 tags exactos; 134 IDs únicos; dos familias por tag; offsets UTF-16 de conectores y cláusulas verificados contra la oración. Tamaño UTF-8 187712 bytes; SHA-256 `9df05f35e56766c31e087dc35c91221de55f9f3fb3d4353605413318b6662015`. Commit del archivo: `73d4b8065c9b8fe3b969d36fe23d5785184a75e9`. Ficha técnica: `docs/OWN_REGIONAL_MORPHOLOGY_SYNTAX_134.md`.

**Límites:** son borradores creados por IA, no corpus humano, gold ni normas regionales certificadas. Revisión por hablantes competentes, derechos y privacidad pendientes. Los tags de escritura/territorio amplio no demuestran por sí solos una variante gramatical diferente. No se ejecutaron typecheck/build/CI porque no se modificó runtime.

**Siguiente paso:** añadir nuevos paradigmas verbales, concordancia y subordinación en cada uno de los 30 idiomas base; mantener separados los contadores de contenido, aprobación, corpus humano, gold y runtime.

## 2026-12-01 — OWN-BASE-VERB-AND-SYNTAX-60

**Objetivo:** ampliar datos de paradigmas verbales y subordinación causal en los 30 idiomas base.

**Archivo:** `data/own-language-packs/drafts/own-original-verb-syntax-60-v0.1.0.jsonl`.

**Contenido:** 30 paradigmas verbales (60? No: 30 registros, cada uno con varias formas) y 30 oraciones sintácticas causales. Se usan flexiones cuando existen y marcadores analíticos/partículas cuando la lengua no flexiona de la misma manera.

**Verificación:** recuperado desde `main`; 60 filas JSONL, 30 idiomas, dos filas por código, IDs únicos y spans UTF-16 coincidentes. UTF-8: 82698 bytes. SHA-256: `396d7642810f86934bb1eb94906169c9bd6d8c86dbca59b421a7c90892f4979f`. Commit: `34347200c776b27b75b7c34efeb2c54eedde9d1d`.

**Límites:** borrador asistido por IA; no corpus humano ni gold; revisión lingüística, derechos y privacidad pendientes. No se ejecutaron typecheck/build/CI por ser un cambio de datos, no runtime.

## 2026-12-01 — OWN-BASE-DERIV-COND-60

**Objetivo:** crear ejemplos de derivación/formación de palabras y subordinación condicional para los 30 idiomas base.

**Archivo:** `data/own-language-packs/drafts/own-original-derivation-conditional-60-v0.1.0.jsonl`.

**Contenido:** 30 registros morfológicos de derivación, composición o formación gramatical y 30 registros sintácticos condicionales.

**Verificación:** recuperación desde `main`; 60 filas JSONL, 30 códigos, 60 IDs únicos, dos filas por idioma y spans UTF-16 correctos. Bytes UTF-8: 73364; SHA-256: `19febea4a927de459b72c475748f00e87de8ed5955f3aa18a022e3bb866d9ecf`. Commit del archivo: `451cf65d4be2030d58e0e4e3093245f1078d620c`.

**Límites:** borrador asistido, sin revisión nativa, derechos o privacidad aprobados; no corpus humano ni gold. No se ejecutaron typecheck/build/CI porque no hubo cambios de runtime.


## 2026-12-01 — OWN-BASE-RELATIVE-COMPLEMENT-60

**Objetivo:** producir ejemplos propios de cláusulas relativas y completivas para cada idioma base, sin traducir desde una lengua pivote ni incorporar material de terceros.

**Archivo de datos:** `data/own-language-packs/drafts/own-original-relative-complement-60-v0.1.0.jsonl`. **Ficha:** `docs/OWN_ORIGINAL_RELATIVE_COMPLEMENT_60.md`.

**Implementación de contenido:** 30 ejemplos de modificación relativa (cabeza, cláusula y relativizador o ausencia explícita) y 30 complementos oracionales (predicado matriz, cláusula y complementizador explícito/pospuesto/ausente). Cada registro conserva tag base, script, dirección, IDs propios y offsets UTF-16.

**Verificación publicada:** GitHub `main` recuperó 60 líneas JSONL; 60 IDs únicos; 30 códigos, exactamente dos filas por código; 30 registros por clase; todos los spans reconstruyen exactamente sus subcadenas. Tamaño UTF-8 83336 bytes; SHA-256 `115c1a18aa320ad6889d64ceb993a62691192adbd947631478b5554de25ad62d`. Commit de datos: `f9ae19fa3e0c1c6065b1e01af676180014c48d90`.

**Decisiones y límites:** en construcciones sin nexo explícito se registra `null` en vez de inventar uno. Marcadores ligados o pospuestos se identifican como candidatos. Son borradores asistidos por IA, no corpus humano, gold ni recursos aprobados; revisión nativa, derechos y privacidad pendientes. No se modificaron manifiestos ni runtime.

**Pruebas:** verificación de datos ejecutada después de publicar; no se ejecutaron typecheck/build/CI por tratarse de datos y documentación sin cambios de código.


## 2026-12-01 — OWN-BASE-AGREEMENT-ORDER-60

**Objetivo:** producir datos propios de concordancia e invariancia y orden de constituyentes para los 30 idiomas base.

**Archivo:** `data/own-language-packs/drafts/own-original-agreement-order-60-v0.1.0.jsonl`. **Ficha técnica:** `docs/OWN_ORIGINAL_AGREEMENT_ORDER_60.md`.

**Contenido:** 30 patrones de concordancia/invariancia (19 overt, 4 partial, 7 invariant en estas muestras) y 30 patrones de orden SVO/SOV/VSO/V2. En cada oración se anotaron spans UTF-16 para los controladores y formas relevantes o para sujeto, predicado, objeto y adjunto. En los casos sin concordancia flexiva obligatoria se dejó constancia expresa.

**Validación:** archivo recuperado desde `main`; 60 filas JSONL, 60 IDs únicos, 30 códigos, exactamente dos filas por idioma, 30 de cada tipo; cero spans inconsistentes y cero diferencias entre orden anotado y el orden lineal de los spans. Bytes UTF-8 80936; SHA-256 `b883c3203653515ed40d91839fc17d6e9269e2018c866661a3aaf4189c8a2cc6`. Commit de datos `464d2a8de6e38941ea40bdceaba9389db27d3efb`.

**Límites:** borrador original asistido por IA, sin validación nativa ni aprobación de derechos/privacidad; no corpus humano/empírico ni gold; no se modificaron manifiestos o runtime. No se ejecutaron typecheck/build/CI por no haber cambios de código.


## 2026-12-01 — OWN-BASE-NEGATION-INTERROGATIVE-60

**Objetivo:** crear ejemplos originales de negación e interrogación polar para cada uno de los 30 idiomas base.

**Archivo:** `data/own-language-packs/drafts/own-original-negation-interrogative-60-v0.1.0.jsonl`. **Ficha:** `docs/OWN_ORIGINAL_NEGATION_INTERROGATIVE_60.md`.

**Contenido:** 30 oraciones negativas con alcance y marcadores (incluidas estrategias discontinuas, afijales, auxiliares y partículas) y 30 preguntas sí/no con partículas, inversión, morfología verbal, entonación o puntuación según la construcción. Los registros distinguen estrategias sin forzar un marcador universal; el tamil conserva la forma verbal interrogativa completa sin inventar una segmentación interna.

**Verificación:** versión final recuperada desde `main`; 60 filas JSONL, 60 IDs únicos, cobertura 30/30 y dos registros por idioma; 30 por clase; cero errores en spans UTF-16, procedencia y notas en español. Tamaño UTF-8 82738; SHA-256 `747c2a929e0583988ad7ae6941487993b11a80b871a7fbcdcb9cef27b5110b81`. Commit final de datos `9aaf6f34352bd52a8a0353c3087df7352c6d4d09`.

**Corrección de calidad:** se sustituyeron notas explicativas en inglés por notas `analysisNoteEs` en español y se volvió a verificar la versión actualizada. No se alteraron las oraciones ni los offsets.

**Límites:** borradores IA, no corpus humano/empírico ni gold; revisión nativa, derechos y privacidad pendientes; no se modificaron manifiestos o runtime. No se ejecutaron typecheck/build/CI al no haber cambios de código.


## 2026-12-01 — OWN-BASE-VOICE-MODALITY-60

- **Objetivo:** añadir ejemplos originales de voz/diátesis y modalidad para los 30 idiomas base, sin traducir desde una lengua pivote ni usar textos/datasets de terceros.
- **Archivo:** `data/own-language-packs/drafts/own-original-voice-modality-60-v0.1.0.jsonl`.
- **Ficha:** `docs/OWN_ORIGINAL_VOICE_MODALITY_60.md`.
- **Contenido:** 30 construcciones pasivas candidatas y 30 construcciones de obligación/necesidad, dos por idioma; se anotan paciente, agente, partes del predicado, marcadores, expresión modal y alcance.
- **Verificación publicada:** recuperación desde GitHub `main`; 60 JSONL parseables, 60 IDs únicos, 30 idiomas, 30 registros por clase, cero errores en spans UTF-16 o metadatos; 78.839 bytes UTF-8; SHA-256 `0b4ebbbe0608ca5d3642520230228fccbb25b9a25fd3284747065b41b818027b`.
- **Correcciones realizadas antes del cierre:** separar auxiliar/predicado discontinuo en noruego y ajustar la estructura paciente-agente de la muestra pasiva urdu; después se volvió a recuperar y validar el archivo.
- **Commit final de datos:** `782699b9bd1e5b1b8775b39f31cd5b66d5436f1f`. Commit de la ficha: `19d9343ac14ad9f9e615d6392b5c98240ec9c233`.
- **Estado:** borradores originales asistidos; revisión lingüística por hablantes competentes, derechos y privacidad pendientes; no corpus empírico, no gold, no integración en manifiestos.
- **Pruebas:** validación estructural de datos, cobertura, unicidad, offsets, procedencia y SHA-256 ejecutada sobre el archivo publicado. No se ejecutaron typecheck/build/CI porque no se modificó código de runtime.

**Continuidad prioritaria:** producir el siguiente lote de 60 registros: aspecto verbal y referencia temporal, con un ejemplo de cada clase por idioma base.


## 2026-12-01 — OWN-BASE-ASPECT-TEMPORAL-60

**Objetivo:** continuar la producción directa de datos originales en los 30 idiomas, sin repetir lotes anteriores.

**Archivos añadidos:**
- `1/data/own-language-packs/drafts/own-original-aspect-temporal-60-v0.1.0.jsonl` — 60 registros (30 aspecto en curso + 30 secuencia temporal).
- `1/scripts/verify-own-aspect-temporal-60.mjs` — verificación de cobertura, procedencia y spans UTF-16; cálculo de byteLength y SHA-256.
- `1/tests/own-aspect-temporal-60.test.mjs` — pruebas de lote, offset alterado y fila ausente.
- `1/docs/OWN_ORIGINAL_ASPECT_TEMPORAL_60.md` — ficha, límites y próximo lote.

**Archivos actualizados:** README, INSTRUCCIONES_IA, orden de contenido, estado, bitácora, README de drafts y package.json. Todos dentro de `1/`.

**Prevalidación de generación:** 60 registros; 30 idiomas; una fila por clase e idioma; 60 IDs y oraciones únicos; todos los spans apuntan exactamente a su subcadena UTF-16. Longitud calculada del JSONL: 77.129 bytes UTF-8.

**Pruebas:** no se afirma ejecución de Node/npm local en esta sesión. Se añadieron tres pruebas Node test y el comando `npm run verify:aspect-temporal`; CI remoto pendiente de comprobar. El preflight de generación verificó offsets y cobertura.

**Límites:** material redactado por IA; hablantes competentes, derechos y privacidad pendientes; no corpus humano, gold ni recurso integrado. Sin cambios en manifiestos o contadores RUNTIME/DATA aprobados.

**Próximo paso:** producir contraste de perfectivo/resultativo y tiempo pasado/futuro en los 30 idiomas.


## 2026-12-01 — OWN-BASE-PERFECTIVE-PAST-FUTURE-60

- **Objetivo:** ampliar contenido propio directamente en los 30 idiomas base sin traducir desde una lengua pivote ni incorporar material de terceros.
- **Datos:** `1/data/own-language-packs/drafts/own-original-perfective-past-future-60-v0.1.0.jsonl`.
- **Ficha:** `1/docs/OWN_ORIGINAL_PERFECTIVE_PAST_FUTURE_60.md`.
- **Contenido:** 30 construcciones perfectivas/resultativas y 30 ejemplos con un evento pasado y una referencia futura; dos registros por idioma, 60 IDs únicos.
- **Soporte agregado:** verificador `1/scripts/verify-own-perfective-past-future-60.mjs`, cuatro pruebas en `1/tests/own-perfective-past-future-60.test.mjs` y comando npm `verify:perfective-past-future`.
- **Prevalidación de la generación:** se verificaron 60 objetos JSONL, cobertura 30/30, unicidad de IDs, una muestra por clase e idioma y correspondencia de los spans con las subcadenas del texto según offsets UTF-16.
- **Correcciones realizadas:** se reubicaron los spans auxiliares de una letra en francés y rumano; se corrigió el perfil de hebreo a RTL.
- **Publicación:** archivo de datos, verificador, prueba y ficha creados en `main`; todos los cambios se limitaron a `1/**`.
- **Pruebas ejecutadas:** no se ejecutó Node.js/npm ni CI desde esta sesión. La prevalidación propia de generación sí se ejecutó; el verificador de Node y sus pruebas quedan pendientes de ejecución real.
- **Estado del contenido:** borrador asistido por IA; revisión por hablantes, derechos y privacidad pendientes; no corpus empírico humano, no gold, no aprobado ni integrado a manifiestos/paquetes.
- **Continuidad:** siguiente lote requerido: 60 ejemplos originales de evidencialidad y modalidad epistémica, uno de cada clase para cada idioma base.


## 2026-12-01 — OWN-BASE-EVIDENTIAL-EPISTEMIC-60

- **Objetivo:** incorporar datos originales de evidencialidad y modalidad epistémica en los 30 idiomas base.
- **Datos:** `1/data/own-language-packs/drafts/own-original-evidential-epistemic-60-v0.1.0.jsonl`.
- **Ficha:** `1/docs/OWN_ORIGINAL_EVIDENTIAL_EPISTEMIC_60.md`.
- **Contenido:** 30 enunciados de inferencia basada en rastros visibles y 30 de posibilidad/incertidumbre, dos registros por idioma; IDs `own-base-ext10-{code}-...`.
- **Soporte:** verificador, cuatro pruebas automatizadas y comando npm dedicado.
- **Prevalidación:** JSONL generado desde cero; se comprobó cobertura 30/30, unicidad de IDs y spans UTF-16 exactos.
- **Pruebas no ejecutadas:** no se ejecutó Node.js/npm, typecheck/build, suite ni CI para este lote. No atribuirles resultados no observados.
- **Estado:** borrador asistido por IA; revisión lingüística nativa, derechos y privacidad pendientes; no corpus humano, no gold, no aprobado ni integrado.
- **Continuidad:** siguiente lote, 60 ejemplos de gradación comparativa/superlativa y cuantificación escalar.


## 2026-12-01 — OWN-BASE-COMPARISON-QUANTITY-60

- **Objetivo:** ampliar las muestras originales de los 30 idiomas con gradación comparativa y cuantificación escalar.
- **Datos:** `1/data/own-language-packs/drafts/own-original-comparison-quantity-60-v0.1.0.jsonl`.
- **Ficha:** `1/docs/OWN_ORIGINAL_COMPARISON_QUANTITY_60.md`.
- **Contenido:** 30 enunciados comparativos de altura y 30 enunciados de cantidad pequeña/restringida, dos registros por idioma; IDs `own-base-ext11-{code}-...`.
- **Soporte:** verificador, cuatro pruebas y comando npm de verificación agregados.
- **Prevalidación:** cobertura 30/30, IDs únicos y offsets UTF-16 reconstruidos contra sus subcadenas.
- **Pruebas no ejecutadas:** no se ejecutó Node.js/npm, suite, build ni CI para este lote. El workflow nuevo debe confirmar ejecución.
- **Estado:** borrador asistido por IA, revisión nativa/derechos/privacidad pendientes, no corpus humano, no gold y sin integración.
- **Continuidad:** siguiente lote, 60 muestras de relaciones espaciales, trayectorias y localización.


## 2026-12-01 — OWN-BASE-SPATIAL-PATH-60

- **Objetivo:** ampliar las muestras de los 30 idiomas con relación locativa estática y estructura de trayectoria.
- **Datos:** `1/data/own-language-packs/drafts/own-original-spatial-path-60-v0.1.0.jsonl`.
- **Ficha:** `1/docs/OWN_ORIGINAL_SPATIAL_PATH_60.md`.
- **Contenido:** 30 oraciones con relación "debajo de" y 30 trayectorias actor→origen→recorrido→meta, dos registros por idioma; IDs `own-base-ext12-{code}-...`.
- **Soporte:** verificador, cuatro pruebas y comando npm dedicado.
- **Prevalidación:** 60 registros, 30/30 idiomas, IDs únicos y spans UTF-16 exactos. Se ajustó el span nominal flexionado del ejemplo tamil antes de publicar.
- **Pruebas no ejecutadas:** no se ejecutó Node.js/npm, build, suite ni CI para este lote. El workflow deberá confirmarlo.
- **Estado:** borrador asistido por IA; revisión nativa/derechos/privacidad pendientes; no corpus humano, no gold y sin integración.
- **Continuidad:** siguiente lote, 60 ejemplos originales de cláusulas relativas y completivas.


## 2026-12-02 — Auditoría estructural de controles bidi y recuperación de suite

- Código en 1/src/unicode-script-profile.ts: profileUnicodeScriptAndDirection ahora devuelve direction.controlAudit, que cuenta marcas direccionales LRM/RLM/ALM, empareja controles embedding/override con PDF y isolates con PDI, y localiza cierres sobrantes y aperturas sin cerrar con offsets UTF-16 absolutos.
- Alcance: auditoría conservadora de balance explícito; no implementa UBA completo, no reordena el manuscrito y no realiza correcciones automáticas.
- Pruebas: cuatro casos añadidos a 1/tests/unicode-script-profile.test.mjs (pares anidados; PDF/PDI huérfanos; aperturas no cerradas; cierre de embedding por PDI y marcas direccionales).
- CI: workflow #46801357232, revisión 2bd2f93b042d7a2640296337af37582f49469ea6: typecheck/build de Carpeta 1 success y suite de Carpeta 1 success.
- Recuperación de bloqueo preexistente en Carpeta 1: corregidos escapes literales en plantillas de 1/scripts/verify-own-relative-complement-60.mjs, que impedían cargar sus pruebas. Commit: 5d4108dff73ede1f5cccbefaebb938f21e6dcc77.
- Estado global de CI: workflow #46801357232 falló después, en typecheck de Carpeta 3; no atribuirlo a Carpeta 1. Los pasos de interpretación y de integración posterior fueron omitidos.
- Estado de fase: RUNTIME-30 sigue abierto; se añadió una subcapacidad de seguridad Unicode, no se cerró el runtime de los 30 idiomas.

## 2026-12-02 — Prueba de controles bidi a través del pipeline canónico

- Se amplió tests/runtime-30-integration.test.mjs con dos escenarios mixtos inglés/hebreo: isolate RTL equilibrado y isolate RTL abierto.
- El texto recorre segmentTextDocument → buildCanonicalTextDocumentModel → profileUnicodeScriptAndDirection; se comprueba direction.controlAudit y el offset UTF-16 absoluto de la apertura no cerrada.
- CI #46801614344, commit faeac7968ca93625ef4c60aa913bba55de807785: typecheck/build de Carpeta 1 PASS; suite de Carpeta 1 PASS.
- Workflow global #46801614344: fallo independiente en typecheck de Carpeta 3; pasos posteriores omitidos. No etiquetar la integración global como PASS.
- La implementación sigue siendo una auditoría estructural de controles explícitos, no UBA completo ni renderizado bidi. RUNTIME-30 no está cerrado.


## 2026-12-02 — Recorrido canónico de los 97 tags de catálogo

- Se amplió `1/tests/runtime-30-integration.test.mjs` para probar 30 tags base + 67 variantes (97 únicos).
- Para cada tag, segmenta word y sentence a través de `segmentCanonicalDocumentLanguage` sobre un documento canónico; exige estado complete, cero bloques omitidos/huecos, locale solicitado y resuelto exacto, reconstrucción literal y spans UTF-16 contiguos.
- Muestras: una sintética original por idioma base, reutilizada para los tags asociados; no se presenta como texto regional auténtico ni prueba dialectal.
- CI #46802028793, commit `711df27e8628c8e06c1088b5ca27d846c596a5fe`: typecheck/build Carpeta 1 PASS; suite completa Carpeta 1 PASS.
- El workflow global mantiene fallo en el typecheck de Carpeta 3. No declarar verde la integración cruzada.
- RUNTIME-30 no se cierra con esta prueba; solo acredita resolución exacta del locale y recorrido técnico de segmentación en el entorno CI.


## 2026-12-02 — Dos lotes nuevos de contenido directo en 30 idiomas

**OWN-BASE-DIRECTIVES-REQUESTS-60**
- Añadidos 60 enunciados: 30 directivas/imperativos y 30 peticiones corteses, dos por idioma base.
- Archivo `data/own-language-packs/drafts/own-original-directives-requests-60-v0.1.0.jsonl`.
- Verificador `scripts/verify-own-directives-requests-60.mjs`, test `tests/own-directives-requests-60.test.mjs`, comando `npm run verify:directives-requests`.
- Prevalidación: 60 IDs únicos, 60 oraciones únicas, 30/30 idiomas, dos por lengua, 0 errores de spans UTF-16, 8 registros RTL.
- CI #46802614579: typecheck/build Carpeta 1 PASS y suite 1164/1164 PASS. Workflow global FAILURE por typecheck de Carpeta 3.

**OWN-BASE-CONCESSIVE-PURPOSE-60**
- Añadidas 60 oraciones: 30 cláusulas concesivas/contrastivas y 30 finales/de propósito, dos por idioma base.
- Archivo `data/own-language-packs/drafts/own-original-concessive-purpose-60-v0.1.0.jsonl`.
- Verificador `scripts/verify-own-concessive-purpose-60.mjs`, test `tests/own-concessive-purpose-60.test.mjs`, comando `npm run verify:concessive-purpose`.
- Prevalidación: 60 IDs únicos, 60 oraciones únicas, 30/30 idiomas, dos por lengua, 0 errores de spans UTF-16, 8 registros RTL.
- CI #46803023046: typecheck/build Carpeta 1 PASS y suite 1168/1168 PASS. Workflow global FAILURE por typecheck de Carpeta 3.

Ambos lotes declaran texto original asistido por IA, escrito directamente en la lengua objetivo, sin traducción pivote ni copia de terceros. Revisión nativa, derechos y privacidad pendientes; no corpus humano/empírico, no gold, sin integración a manifiestos.



## 2026-12-01 — OWN-BASE-INFORMATION-STRUCTURE-REPORTED-SPEECH-60

- **Objetivo:** ampliar el contenido original de los 30 idiomas base sin repetir familias ya incorporadas.
- **Inventario revisado:** se comprobaron los lotes JSONL ya existentes; la familia nueva de tópico–comentario + discurso indirecto no estaba registrada como lote propio.
- **Datos publicados:** `1/data/own-language-packs/drafts/own-original-information-structure-reported-speech-60-v0.1.0.jsonl` — 60 filas: 30 estructuras tópico–comentario y 30 reportes indirectos.
- **Ficha:** `1/docs/OWN_ORIGINAL_INFORMATION_STRUCTURE_REPORTED_SPEECH_60.md`.
- **Soporte:** `1/scripts/verify-own-information-structure-reported-speech-60.mjs`, `1/tests/own-information-structure-reported-speech-60.test.mjs` y comando `verify:information-structure-reported-speech` añadido a `1/package.json`.
- **Prevalidación de generación:** cobertura 30/30, dos registros por idioma, 60 IDs únicos, 0 spans inconsistentes; tamaño 99.131 bytes UTF-8.
- **Publicación:** commit de datos `11418a7194ee19849cf7e44e8363331028dfc3fa`; ficha `d3d1eb5575ebd5a7eead3fa235b5be198ef63362`; verificador `3cbbd5eedb8aea004e8087b968c3406f2334e9d0`; prueba `e05f6f98f0d45139b1f66de06c4c7e76a9149d9a`; package `e570066512cf748da4222f51b75486c5c9d3754f`.
- **Pruebas:** se agregaron cuatro casos reproducibles (cobertura correcta, span desplazado, ID duplicado y fila ausente). No se ejecutaron Node.js/npm, typecheck, build, suite ni CI durante esta sesión.
- **Estado:** borrador asistido por IA; revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold, no aprobado y sin integración a manifiestos.
- **Siguiente paso:** producir foco contrastivo/realce informativo y preguntas indirectas subordinadas en los 30 idiomas, después de verificar que no haya un lote concurrente que cubra las mismas construcciones.



## 2026-12-02 UTC — Evidencia CI posterior a OWN-BASE-INFORMATION-STRUCTURE-REPORTED-SPEECH-60

- Workflow: [Cross-area contract integration #46803876137](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46803876137), commit revisado `e570066512cf748da4222f51b75486c5c9d3754f`.
- Carpeta 1: typecheck/build **PASS**; suite de pruebas **1.172/1.172 PASS**, 0 fail, 0 skipped.
- Los tests del lote aparecen en los logs: cobertura 30 idiomas (test 848), rechazo de span UTF-16 desplazado (test 849), rechazo de fila ausente (test 851); el cuarto test de IDs duplicados también forma parte de la suite y el conjunto termina 1.172/1.172. La comprobación de IDs duplicados comparte además el test general de validación de la suite.
- Bloqueos ajenos a esta carpeta: Carpeta 2, una prueba de versión `0.5.0` esperada frente a `0.6.0` real; Carpeta 3, TS1127/otros errores sintácticos por carácter inválido en `src/narrative-event-entity-linking.ts:36`.
- Resultado: no se modifica código fuera de `1/**`. Carpeta 1 queda con validación independiente PASS en ese commit; la integración global permanece FAILURE. No confundir ambos estados.



## 2026-12-01 — OWN-BASE-CONTRASTIVE-FOCUS-INDIRECT-QUESTIONS-60

- **Objetivo:** ampliar contenido sintáctico/discursivo original de los 30 idiomas base sin duplicar lotes previos.
- **Inventario revisado:** se comparó el lote de interrogativas directas negativas/interrogativas y el de tópico–comentario/discurso referido. No se reutilizaron las preguntas directas simples; la nueva familia se limita a interrogativas subordinadas. No había lote específico de foco contrastivo en el inventario.
- **Datos publicados:** `1/data/own-language-packs/drafts/own-original-contrastive-focus-indirect-questions-60-v0.1.0.jsonl` — 60 filas: 30 de foco contrastivo y 30 de interrogativas indirectas.
- **Ficha:** `1/docs/OWN_ORIGINAL_CONTRASTIVE_FOCUS_INDIRECT_QUESTIONS_60.md`.
- **Soporte:** `1/scripts/verify-own-contrastive-focus-indirect-questions-60.mjs`, `1/tests/own-contrastive-focus-indirect-questions-60.test.mjs` y comando `verify:contrastive-focus-indirect-questions` añadido a `1/package.json`.
- **Prevalidación de generación:** 60 filas, 30/30 idiomas, IDs únicos, dos por lengua, 23 preguntas de contenido, 7 polares y cero spans incorrectos. Tamaño 97.139 bytes UTF-8.
- **Publicación:** datos `90832aaf2a3e171f695ce38b85051b8014b20544`; ficha `d3474c507f55e1b15cf8660e2ce4a37bff34d6e1`; verificador `574e3a1a7a5c7ad64798f07dd8ab16039b71ef71`; tests `1e83dbe63af48e14acf17c46f35996fa9571a585`; package `55356298ae675eb0b21aed49ca0584a78e0346d0`.
- **Pruebas:** añadidos cuatro casos automatizados para cobertura, span de foco desplazado, ID duplicado y elemento interrogativo desplazado. No se ejecutaron Node.js/npm, typecheck, build, suite ni CI en esta sesión.
- **Estado:** borradores IA; revisión nativa/regional, derechos y privacidad pendientes; no corpus humano/empírico, no gold, no aprobado y sin integración a manifiestos/paquetes.
- **Siguiente paso:** evidencialidad reportativa y reformulación/eco correctivo, 30 registros por familia, tras nueva inspección del inventario.



## 2026-12-01 — OWN-BASE-REPORTATIVE-EVIDENCE-DISCOURSE-SELF-REPAIR-60

- **Datos publicados:** 60 oraciones originales candidatas, 30 de evidencialidad reportativa atribuida a registro documental y 30 de autocorrección discursiva, dos por idioma base.
- **Archivo:** `1/data/own-language-packs/drafts/own-original-reportative-evidence-discourse-self-repair-60-v0.1.0.jsonl`.
- **Ficha:** `1/docs/OWN_ORIGINAL_REPORTATIVE_EVIDENCE_DISCOURSE_SELF_REPAIR_60.md`.
- **Soporte:** `1/scripts/verify-own-reportative-evidence-discourse-self-repair-60.mjs`, `1/tests/own-reportative-evidence-discourse-self-repair-60.test.mjs`; comando npm `verify:reportative-evidence-discourse-self-repair`.
- **Prevalidación de generación:** 60 filas, 30/30 idiomas, 60 IDs únicos, dos por lengua, 0 spans UTF-16 inconsistentes; 104.191 bytes UTF-8.
- **Commits:** datos `3fc2c56d1b516585eb31e38f71c6732e3885cc7c`; ficha `e027198fb9f8b1c27b7c50b2d5d5230739941127`; verificador `3d2b201883a73056069fe3f60d7cc61c65e2d3fd`; prueba `dc0eca63bffe6d889ed8369490ca4ce124d75ec3`; package `7edda6ad8ae70691c8aa5e392bfcbb8223fab00c`.
- **Pruebas:** cuatro casos automatizados para cobertura, fuente desplazada, ID duplicado y expresión corregida desplazada. Node.js/npm, typecheck, build, suite y CI no se ejecutaron en esta sesión.
- **Estado:** borradores asistidos por IA; revisión nativa/regional, derechos y privacidad pendientes; no corpus humano/empírico, no gold, no aprobado y sin integración.
- **Siguiente paso:** 30 ejemplos de evidencialidad testimonial/observacional y 30 de reformulación metalingüística, tras comprobar inventario actualizado.



## Anexo de validación CI — 2026-12-02 UTC

El workflow [Cross-area contract integration #46805262186](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46805262186), ejecutado sobre el commit `7edda6ad8ae70691c8aa5e392bfcbb8223fab00c`, confirmó para Carpeta 1:

- Typecheck/build independientes: **PASS**.
- Suite completa de Carpeta 1: **1.180/1.180 PASS**, 0 fallos y 0 omitidas.
- Los cuatro casos de este lote aparecen como `ok`: cobertura reportativa/autocorrección en 30 idiomas (test 887), rechazo de fuente con span desplazado (888), rechazo de IDs duplicados (test 889 dentro de la secuencia; el registro general de duplicados también se mantiene) y rechazo de expresión corregida con span desplazado (890).

El workflow global terminó en `failure` por el typecheck de Carpeta 3: `src/narrative-event-entity-linking.ts:36` informa TS1127 (carácter inválido) y errores sintácticos derivados. Carpeta 1 no presenta fallos en esta ejecución; no se modificó la carpeta de otra área. La integración cruzada permanece pendiente.


## 2026-12-01 — OWN-BASE-TESTIMONIAL-OBSERVATION-METALINGUISTIC-60

- Se inspeccionaron el mandato operativo y el inventario de lotes antes de producir contenido nuevo.
- Se añadieron 60 muestras originales: 30 observaciones auditivas directas con persona testigo identificada y 30 reformulaciones metalingüísticas que corrigen una denominación imprecisa; dos muestras por idioma base.
- Datos: `1/data/own-language-packs/drafts/own-original-testimonial-observation-metalinguistic-reformulation-60-v0.1.0.jsonl`.
- Ficha: `1/docs/OWN_ORIGINAL_TESTIMONIAL_OBSERVATION_METALINGUISTIC_REFORMULATION_60.md`.
- Verificador y prueba: `1/scripts/verify-own-testimonial-observation-metalinguistic-reformulation-60.mjs`; `1/tests/own-testimonial-observation-metalinguistic-reformulation-60.test.mjs`.
- Comando npm: `verify:testimonial-observation-metalinguistic-reformulation`.
- Prevalidación: 60 filas, 30/30 idiomas, IDs únicos, 0 spans inconsistentes, 109.418 bytes UTF-8.
- Commit de datos: `c58d8091cde5606420c7b2e88cc41c91c8a8ae42`; ficha `a8f8ba4476ed9f40aa7efc6e641e699db45cae48`; prueba `1f39de01128dc9aff704c0ce14395510aeef34f1`; package `3de8086abfdc05aa43ce57f7eedbaacaf53e8166`. El verificador fue publicado en main y se confirmó su presencia con lectura posterior.
- CI y Node/npm para esta tanda: pendiente al momento de la documentación.
- Procedencia y aceptación: contenido original asistido por IA, candidato; revisión lingüística, derechos y privacidad pendientes; no corpus humano, no gold y sin integración.



## Validación CI — ejecución #46806089532

[Workflow de GitHub Actions](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46806089532), sobre la revisión que incluye estos datos, confirmó:

- Typecheck/build de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1.184/1.184 PASS**, 0 fallos y 0 omitidas.
- Los cuatro tests añadidos por este lote aparecen aprobados: cobertura 30 idiomas (test 900), identidad del testigo con span desplazado (901), ID duplicado (902) y término corregido con span desplazado (903).

La integración general encontró un error independiente en el typecheck de Carpeta 3: `src/narrative-event-entity-linking.ts:36`, TS1127 (carácter inválido), junto con errores sintácticos derivados. En el momento de registrar esta nota, el workflow seguía en curso en otros pasos. No se modificó Carpeta 3.



## 2026-12-01 — OWN-BASE-ALTERNATIVE-COORDINATION-RESULTATIVE-CLAUSES-60

- Se revisó el inventario de contenido existente antes de seleccionar fenómenos no cubiertos. Se descartaron condicionales, cláusulas de propósito/concesión, relativas/completivas y causas ya registradas.
- Se publicaron 60 ejemplos originales: 30 coordinaciones disyuntivas y 30 cláusulas consecutivas/resultativas; dos por idioma base.
- Archivo: `1/data/own-language-packs/drafts/own-original-alternative-coordination-resultative-clauses-60-v0.1.0.jsonl`.
- Ficha: `1/docs/OWN_ORIGINAL_ALTERNATIVE_COORDINATION_RESULTATIVE_CLAUSES_60.md`.
- Verificador: `1/scripts/verify-own-alternative-coordination-resultative-clauses-60.mjs`; tests: `1/tests/own-alternative-coordination-resultative-clauses-60.test.mjs`.
- Comando npm: `verify:alternative-coordination-resultative-clauses`.
- Prevalidación de generación: 60 registros, 30/30 idiomas, 60 IDs únicos, 60 oraciones distintas y 0 errores de spans UTF-16; 103.789 bytes.
- Commits: datos `14c46eed42fbcd8f08865c528c76ea6852e56a4c`; ficha `5c7be9c09b8d9628197b7d49700b89857ecfa90e`; verificador `0a1c18ced2d6316c7a432822c9eb29b8fd81f5d8`; tests `ae026ed80fd3df358d31c410f287abaa5828b8f2`; package `32d0d7a428dd3222e742af7560b8fc97ea9b9c9a`.
- CI/npm de esta revisión: pendiente.
- Estado: borradores originales asistidos por IA, candidatos; revisión lingüística, derechos y privacidad pendientes; no corpus humano, no gold ni integración.



## Validación CI — ejecución #46806604951

[Workflow de GitHub Actions](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46806604951), correspondiente al commit que registra el verificador npm de esta tanda:

- Typecheck/build independientes de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1.188/1.188 PASS**, 0 fallos.
- Los cuatro tests nuevos aparecen aprobados: cobertura de disyunción/resultativas (821), coordinante desplazado (822), ID duplicado (823) y cláusula resultativa desplazada (824).

El workflow global terminó en `failure` por errores independientes en Carpeta 2: `src/source-acquisition-batch.ts:172` y `src/source-acquisition-gold-evaluation.ts:180`, ambos TS1002 (`Unterminated string literal`). No se modificó Carpeta 2. La suite y compilación de Carpeta 1 sí finalizaron satisfactoriamente.


## 2026-12-02 — DATA-75: preguntas confirmatorias en 30 idiomas

- Se revisó el historial DATA-67 a DATA-74 y se seleccionó una función pragmática no registrada como lote dedicado: marcadores finales de confirmación.
- Se publicaron 60 borradores originales: una aserción afirmativa y una negativa por cada uno de los 30 idiomas base.
- Datos: `1/data/own-language-packs/drafts/own-original-confirmation-tags-60-v0.1.0.jsonl`; ficha: `1/docs/OWN_ORIGINAL_CONFIRMATION_TAGS_60.md`.
- Verificador: `1/scripts/verify-own-confirmation-tags-60.mjs`; pruebas: `1/tests/own-confirmation-tags-60.test.mjs`; comando npm: `verify:confirmation-tags`.
- Prevalidación: 60 filas, 30/30 idiomas, 30 positivas y 30 negativas, 60 IDs y oraciones únicas, spans de aserción/marcador/oración revisados en UTF-16; 95374 bytes UTF-8.
- Procedencia: redacción original asistida por IA, sin datos externos copiados/importados. No se integró en paquetes funcionales ni manifiestos.
- Estado: candidate; revisión nativa/regional, registro/prosodia, derechos y privacidad pendientes; no corpus humano/empírico, no gold, no aprobado ni integrado. No modifica DATA-30/RUNTIME-30/COMPRENSIÓN-30.
- CI y ejecución Node/npm de este commit: pendientes de confirmación; no declarar PASS anticipadamente.


## CI confirmada — DATA-75 / workflow #46841259277 (2026-12-02)

- Commit probado: f2309f7a64fa2c07985d99bd302b22149967926e; ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46841259277.
- Carpeta 1: typecheck/build PASS; suite completa 1.428/1.428 PASS, 0 fallos. El verificador DATA-75 confirmó 60 filas, 30/30 idiomas, 30 afirmativas/30 negativas, UTF-8 95.374 bytes y SHA-256 3949b12851e3f83f0ff0730e3ef58a91b14a3a6d92bf7d90522585c2fb3aad29.
- Carpeta 2: typecheck/build PASS y suite 1.028/1.028 PASS; auditoría QA 30 idiomas/97 tags completada.
- La integración global terminó en FAILURE por errores TypeScript del build independiente de Carpeta 3 (módulos src/narrative-*, con errores de tipado e inferencia any/valores posiblemente undefined). La interpretación de borradores, suite de Carpeta 3 e integración cruzada quedaron omitidas.
- Alcance: DATA-75 y la validación independiente de Carpeta 1 están correctas en el commit probado. No se tocaron Carpetas 2 o 3.


## 2026-12-02 — DATA-76: preguntas retóricas en 30 idiomas

- Se revisó el índice DATA-67 a DATA-75 y no se encontró una familia dedicada de preguntas retóricas. DATA-76 separa preguntas evaluativas negativas de preguntas de afirmación evidente.
- Se publicaron 60 borradores originales, dos por cada uno de los 30 idiomas base.
- Datos: 1/data/own-language-packs/drafts/own-original-rhetorical-questions-60-v0.1.0.jsonl; ficha: 1/docs/OWN_ORIGINAL_RHETORICAL_QUESTIONS_60.md.
- Verificador: 1/scripts/verify-own-rhetorical-questions-60.mjs; pruebas: 1/tests/own-rhetorical-questions-60.test.mjs; comando npm: verify:rhetorical-questions.
- Prevalidación: 60 registros, 30/30 idiomas, 30 por estrategia, 60 IDs/textos únicos y cuatro tipos de spans UTF-16 por fila comprobados; tamaño UTF-8 105365 bytes.
- Procedencia: redacción original asistida por IA, sin datos de terceros copiados/importados. No integrado en manifiestos ni recursos funcionales.
- Límites: lectura retórica, naturalidad, registro, revisión competente, derechos y privacidad pendientes; no corpus humano/empírico, no gold, no aprobado ni integrado. No cambia DATA-30/RUNTIME-30/COMPRENSIÓN-30.
- CI del commit: pendiente; no declarar PASS hasta inspeccionar GitHub Actions.


## Validación CI — workflow #46842562247

La ejecución sobre el commit 66b0327416e39185f8aea08e33517cf99f9e633a confirmó typecheck/build de Carpeta 1 PASS y suite completa 1.436/1.436 PASS, 0 fallos. El verificador aprobó 60 registros, 30/30 idiomas, 30 preguntas negativas evaluativas y 30 afirmativas evidentes; 105.365 bytes UTF-8; SHA-256 40b6774004206acc7d988463ec8ff56f91977b91cc1776998c8966cfc5de486f.

Carpeta 2 también pasó typecheck/build y suite 1.028/1.028. El workflow global terminó en FAILURE por errores TypeScript del build independiente de Carpeta 3; su suite y la integración cruzada se omitieron. La validación de Carpeta 1 se registra por separado.


## 2026-12-02 — DATA-77: felicitación y condolencia en 30 idiomas

- Revisión del inventario: disculpa/agradecimiento, saludo/despedida, directivas/peticiones, aceptación/rechazo, advertencia/tranquilización, confirmación y preguntas retóricas ya estaban cubiertos; se evitó repetirlos.
- Se añadieron 60 borradores originales: 30 felicitaciones por logro y 30 condolencias por duelo con ofrecimiento de compañía, dos por cada idioma base.
- Datos: `1/data/own-language-packs/drafts/own-original-congratulation-condolence-60-v0.1.0.jsonl`; ficha: `1/docs/OWN_ORIGINAL_CONGRATULATION_CONDOLENCE_60.md`.
- Verificador: `1/scripts/verify-own-congratulation-condolence-60.mjs`; pruebas: `1/tests/own-congratulation-condolence-60.test.mjs`; comando npm: `verify:congratulation-condolence`.
- Prevalidación de generación: 60 filas, 30/30 idiomas, 30 por familia, 60 IDs y oraciones únicas, spans UTF-16 de texto/marcador/contexto revisados; 110081 bytes UTF-8.
- Procedencia: redacción original asistida por IA directamente en lengua objetivo, sin datasets de terceros; estado candidate, no humano/empírico/gold, sin integración. Revisión competente/cultural, derechos y privacidad pendientes. No modifica DATA-30/RUNTIME-30/COMPRENSIÓN-30.
- CI de este commit pendiente; no declarar PASS antes de consultar Actions.


## DATA-77 — corrección tras CI inicial (2026-12-02)

La primera ejecución [#46843481382](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46843481382) confirmó build/typecheck de Carpeta 1 PASS, pero la suite de Carpeta 1 FAIL. La revisión de los archivos propios identificó dos defectos introducidos en DATA-77: un `await import()` dentro de un callback síncrono del test CLI y una comprobación de unicidad de oraciones limitada por idioma, mientras la regresión esperaba unicidad global. Se sustituyó por imports estáticos de Node y una comprobación global de la oración. No se modifica el JSONL ni los textos. La CI de esta corrección debe confirmar el resultado; la primera ejecución también falló en el build independiente de Carpeta 3 por errores TypeScript ajenos.


## CI confirmada — DATA-77 tras corrección / workflow #46843890130

- Commit validado: `a85472327f8223d2a23787d0269b311b9b793b94`; [ejecución](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46843890130).
- Carpeta 1: typecheck/build **PASS** y suite completa **PASS**. El verificador del lote se ejecuta como parte de dicha suite; ocho pruebas específicas de DATA-77.
- Carpeta 2: typecheck/build y suite **PASS**; auditoría de QA 30 idiomas/97 variantes **PASS**.
- Workflow global: **FAILURE** por errores TypeScript en el build independiente de Carpeta 3. Interpretación, suite de Carpeta 3 e integración cruzada omitidas.
- Primer intento DATA-77: suite de Carpeta 1 falló debido a un `await import()` dentro de callback síncrono y a una comprobación de unicidad limitada por idioma. Se corrigieron ambos defectos en el commit validado; el JSONL de muestras no cambió.


## 2026-12-02 — DATA-78: invitaciones y ofrecimientos prácticos en 30 idiomas

- Revisión del inventario: peticiones, aceptación/rechazo, saludos/despedidas, disculpas/agradecimientos, advertencias/tranquilización, felicitaciones/condolencias y preguntas ya tenían lotes dedicados; se eligieron dos actos sociales diferenciados.
- Se añadieron 60 borradores originales candidatos: 30 invitaciones a una actividad compartida y 30 ofrecimientos voluntarios de ayuda práctica, dos registros por cada uno de los 30 idiomas base.
- Datos: `1/data/own-language-packs/drafts/own-original-invitation-practical-offer-60-v0.1.0.jsonl`; ficha: `1/docs/OWN_ORIGINAL_INVITATION_PRACTICAL_OFFER_60.md`.
- Verificador: `1/scripts/verify-own-invitation-practical-offer-60.mjs`; pruebas: `1/tests/own-invitation-practical-offer-60.test.mjs`; comando npm `verify:invitation-practical-offer`.
- Prevalidación: 60 filas, 30/30 idiomas, 30 por familia, 60 IDs y oraciones únicas; spans UTF-16 comprobados; 109828 bytes UTF-8.
- Procedencia: redacción original asistida por IA directamente en lenguas objetivo, sin datasets ni traducciones de terceros. Estado candidate; no corpus humano/empírico/gold, no integración. Revisión nativa/regional, cortesía, registro, derechos y privacidad pendientes. No cambia DATA-30/RUNTIME-30/COMPRENSIÓN-30.
- CI de este commit pendiente; no declarar PASS anticipadamente.


## Validación CI — DATA-78 / workflow #46845704754

[GitHub Actions](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46845704754), commit de corrección `92697ce84e8d586fdfa703e4577a960dd6d7d058`:

- Carpeta 1 typecheck/build: **PASS**.
- Suite completa de Carpeta 1: **1.453/1.453 PASS**, cero fallos. Los nueve tests de DATA-78 pasaron (tests 998–1006), incluida la cobertura 30/30, los cinco rechazos de spans UTF-16, duplicados/procedencia y ejecución CLI del verificador.
- Carpeta 2 typecheck/build: **PASS**; suite: **1.027 PASS / 3 FAIL** por expectativas previas de DATA-70 sobre recuentos/fixtures e ingesta de textos. No son fallos de DATA-78.
- Auditoría de paquetes lingüísticos, validación de muestras base 30/30, ingesta local y auditoría QA 30/97: **PASS**.
- Workflow global: **FAILURE** por errores TypeScript del build independiente de Carpeta 3 y los tres tests DATA-70 de Carpeta 2. La interpretación de borradores, suite F3 e integración cruzada quedaron omitidas.
- Corrección aplicada en DATA-78: cinco tests negativos de span esperaban el mensaje de subcadena, pero la validación detecta antes la longitud UTF-16 incorrecta. Se corrigieron las expectativas; el JSONL y sus 60 oraciones permanecen sin cambios.


### 2026-12-05 — autorización y pipeline de entrenamiento externo Tatoeba

- Cambios: `1/scripts/external-corpus-policy.mjs`, `1/scripts/acquire-tatoeba-corpus.mjs`, `1/data/external-corpus/sources.json`, `1/package.json`, `.github/workflows/area-1-authorized-corpus-training.yml` y pruebas de política/autoridad.
- La allowlist habilita solo ocho operaciones del flujo Tatoeba; no habilita genéricamente Common Voice, CLDR, UD ni importación de otros corpus.
- Tatoeba: solo registros de texto cuyo campo de licencia sea CC0 1.0 o CC BY 2.0 FR. Se conserva atribución por colaborador y URL de sentencia/licencia; se excluyen registros problemáticos/no aprobados/sin licencia y audio.
- Se corrigió el lector del registro para consultar `registry.authorization` y validar `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04`, `trainingAllowed`, `evaluationAllowed`, y restricciones de no redistribución/no integración del producto.
- Workflow activado: `RUNTIME-30 — license-verified Tatoeba linguistic profile training`, run #47451774951, queued al cierre de esta entrada. No se ha confirmado aún adquisición ni entrenamiento.
- Fuentes de licencia: Tatoeba, “Using the Tatoeba Corpus for Your Own Projects” y “Download sentences”: CC BY 2.0 FR por defecto y subconjunto CC0; audio excluido por tener licencias separadas.
- Alcance técnico: perfil estadístico Unicode character n-gram, no modelo neuronal ni motor de comprensión. El resultado apoya normalización/identificación ortográfica, no comprensión narrativa profunda.


### 2026-12-05 — CI de RUNTIME-30 y ejecución Tatoeba

- CI específica #47452468668 success: build/type-check, 16/16 verificaciones de política y 151/151 regresiones sintéticas, 0 fallos.
- Workflow de entrenamiento #47452468650: type-check, compilación, regresiones y benchmarks success; paso de adquisición/auditoría/entrenamiento privado en progreso al registrar esta entrada.
- Se documentó y corrigió el fallo anterior #47451774951, que se detuvo en la suite por tres expectativas obsoletas (rutas de pruebas y política histórica). El nuevo run ya supera esos controles.
- Pendiente: confirmar resultado final del lote Tatoeba. No publicar corpus ni modelos; solo agregados de licencia/volumen/calidad.


### 2026-12-05 — adquisición Tatoeba y bloqueo antes del entrenamiento

- Run #47452468650 descargó/auditó 29.574 registros de texto de Tatoeba para los 30 códigos de idioma solicitados, pero terminó `blocked-before-training`; el JSON de resultado indica `trainingExecuted=false`. El staging privado se eliminó.
- Se identificó una inconsistencia de configuración: el generador del manifiesto auditaba Common Voice incluso cuando la fuente seguía deshabilitada. Se cambió para auditar/incluir Common Voice únicamente si su registro tiene permiso específico y lista de licencias permitidas; Tatoeba queda como fuente única del manifiesto.
- Se añadieron pruebas para el manifiesto Tatoeba-only y campos agregados de diagnóstico seguro en el resumen del workflow. Confirmación de entrenamiento real pendiente del run #47453785928 y el siguiente run #47453913895.

## 2026-12-05 — RUNTIME-30: reconciliación morfológica y relaciones gramaticales

- **Commit implementado:** \`f2cdaf7ee1e5afbe2e72b51929f4550b900cc64a\` — \`feat(runtime-30): reconcile morphology with grammatical dependencies\`.
- Se añadió \`src/language-morphosyntax-relations.ts\`, que compara las categorías UPOS de formas morfológicas aprobadas contra tokens y dependencias de una anotación sintáctica exacta, usando el mismo texto y offsets UTF-16 absolutos.
- El resultado distingue \`consistent\`, \`ambiguous\`, \`conflict\` y \`unverified\`; conserva todas las lecturas homógrafas y todas las alternativas sintácticas. No corrige anotaciones ni inventa relaciones cuando falta morfología.
- Integración en \`processLanguageDocument\` mediante \`grammaticalRelationProfiles\`; API pública actualizada. Schema del runtime: 1.3.0; engine: 0.6.21.
- Siete pruebas nuevas de la reconciliación directa: **7/7 PASS** (suite completa, tests 748–754), cubriendo coincidencia UPOS, conflicto, ambigüedad morfológica, ausencia de recurso, ambigüedad sintáctica, oración sin anotación y rechazo de spans/dependencias inválidos.
- [CI Área 1 #47458743871](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47458743871): **SUCCESS**. TypeScript/build y regresiones en Node.js 26 para Ubuntu, macOS y Windows: PASS; suite completa de Área 1: **2.129/2.129 PASS**, 0 fallos; benchmark, auditoría de paquetes de 30 idiomas y verificación de muestras originales: PASS.
- [Regresiones sintéticas y guardas de licencia #47458743855](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47458743855): **SUCCESS**; comprobaciones de política y regresiones RUNTIME-30 aprobadas.
- Los pasos de adquisición/entrenamiento externo de #47458743871 quedaron omitidos; esta entrega no cuenta como adquisición de corpus ni como perfiles entrenados.
- La aceptación lingüística independiente sigue sin certificarse: las pruebas técnicas no sustituyen revisión por hablantes competentes ni gold por idioma/variante.

### Siguiente verificación práctica

- Se añadió una prueba end-to-end que carga dos paquetes sintéticos a través de los cargadores verificados y llama a \`processLanguageDocument\` con ambos recursos. La prueba y su inclusión en \`verify:runtime-30\` quedan sujetas a CI del commit posterior.
- Después de validar ese recorrido, extender recursos revisados por idioma y variante, y avanzar a concordancia, relaciones entre cláusulas y desambiguación contextual sin elevar borradores pendientes a recursos aprobados.

## 2026-12-05 — RUNTIME-30: compatibilidad morfológica explícita y cierre de regresiones

- **Implementación funcional:** commit 18745ea3b61febbf9785c15b5d8b4e540ad196bb. Se amplió reconcileLanguageMorphosyntax para comparar rasgos UD FEATS explícitos en nsubj, amod y det, sin alterar las dependencias fuente.
- **Corrección semántica:** commit 6241c1c84690803a7eff88f0b0d6bc002c25bdf7. Un rasgo no marcado en un análisis morfológico existente queda not-applicable; unverified se reserva para evidencia morfológica ausente. Esto evita penalizar al inglés por determinantes sin marca de número y evita inferir concordancia cuando falta el análisis de un extremo.
- API: grammaticalRelationProfiles; runtime schema 1.4.0, engine 0.6.22; perfil cruzado schema 1.1.0, engine 0.2.0.
- Suite completa Área 1 #47461955295: 2.142/2.142 PASS, cero fallos; build/typecheck y benchmarks PASS; auditoría de paquetes propios de 30 idiomas y verificación de muestras originales PASS.
- Matriz Node.js 26 de #47461955295: Ubuntu, macOS y Windows 3/3 SUCCESS, incluidas las pruebas multilingües y Unicode.
- Regresiones de política/sintéticas #47461955347: 151/151 pruebas RUNTIME-30 y 16/16 verificaciones de política PASS.
- En el log de #47461955295 se confirma el caso end-to-end "verified morphology-syntax integration traverses all 30 base locales": PASS. Carga recursos morfológicos y sintácticos de prueba por los loaders verificados y procesa cada idioma mediante processLanguageDocument.
- Se corrigió el guard self-grep del workflow reference-only en el commit 42928eef3a64eee2602ee541c4b16a6f1e7c96a7. La nueva CI #47462197063 estaba en ejecución al registrar esta entrada.
- Ningún workflow de esta tanda adquirió ni entrenó con corpus externo; los pasos relacionados aparecen skipped conforme a OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03.
- La cobertura técnica no es aceptación gold: siguen pendientes revisión por hablantes competentes y conjuntos adjudicados para los 30 idiomas y variantes.

### Próxima implementación

- Preservar relaciones entre cláusulas y conectores desde las anotaciones sintácticas exactas.
- Ampliar diagnósticos de concordancia solo cuando existan rasgos explícitos comparables; mantener not-applicable, unverified, ambiguous y conflict separados.
- Avanzar interpretación contextual y pragmática como capas distintas; los tests sintéticos no se presentan como corpus humanos.

## 2026-12-05 — RUNTIME-30: preservación de relaciones entre cláusulas y CI integral

- **Entrega:** commits e73ef4b58bd3d4609dff2055132a863e1e449f98 y corrección de frontera 6331ccc7cbd627bd395b29f01b8ef6dc17326b28.
- Se añadió clauseEvidence al perfil de cada candidato sintáctico combinado: relación, construcción, lista de cláusulas con roles y texto, conector, spans UTF-16 absolutos y procedencia (referencia, evidencia de revisión, dos revisores, fecha y SHA-256).
- La validación re-comprueba cada span contra el texto original; admite spans anidados y rechaza spans cruzados, texto alterado, conectores incompletos y procedencia malformada. Las etiquetas temporales/causales se conservan como anotaciones del recurso; no se infiere causalidad.
- Runtime actualizado a schema 1.5.0 / engine 0.6.23; perfil morfosintáctico a schema 1.2.0 / engine 0.3.0.
- Área 1 #47462867490: **2.145/2.145 PASS**, 0 fallos; TypeScript/build, benchmarks, auditoría de paquetes propios y verificación de muestras originales PASS.
- Tests observados en log: 760 (conserva relación temporal, conector y procedencia), 761 (rechaza spans de fuente incorrectos), 769 (integración morfosintáctica 30/30 base) y 770 (preserva cláusula/conector a través de processLanguageDocument): PASS.
- Matriz Node.js 26: Ubuntu/macOS/Windows **3/3 SUCCESS**; Unicode, codificación y runtime multilingüe PASS.
- Política reference-only #47462867680: SUCCESS; el workflow no invoca adquisición de corpus externo. Los pasos de adquisición/entrenamiento quedaron omitidos.
- Cross-area #47462867501: builds independientes 1/2/3, auditoría paquetes propios 30/30, verificación muestras originales, ingesta local a Área 2 e interpretación de borradores sintéticos en 30 idiomas: PASS; la suite final de carpetas seguía en ejecución al actualizar esta entrada.
- La aceptación lingüística gold sigue separada: 0/30 bases y 0/97 variantes con validación humana independiente registrada.

## 2026-12-05 — alineación geométrica de cláusulas y dependencias; política externa en Área 3

- RUNTIME-30 amplió clauseEvidence con dependencyAlignment. Cada arco sintáctico se clasifica como within-same-clause, crosses-clause-boundary, root-attachment, partial-token-overlap u outside-annotated-clauses. Solo usa spans y arcos originales; no inventa dependencias ni significado causal.
- Si un token corta el límite de un span, se informa partial-token-overlap, se emite warning y el perfil del candidato queda parcial.
- Runtime schema 1.6.0 / engine 0.6.24; perfil cruzado schema 1.3.0 / engine 0.4.0.
- Área 1 #47464052607: **2.146/2.146 PASS**, 0 fallos; matrix Node.js 26 Ubuntu/macOS/Windows 3/3 SUCCESS; benchmark, auditoría de paquetes propios 30 idiomas y verificación de muestras originales PASS.
- Tests directos 760–762 y E2E 769–771 PASS; incluyen arco advcl que cruza de subordinada a principal y solapamiento parcial de tokens con span.
- Área 3 #47464355552: SUCCESS; los evaluadores externos LitBank/StorySparkQA quedan bloqueados antes de leer datos y los 29 registros históricos siguen en cuarentena.
- Área 2→3 #47464355519: SUCCESS; builds, suites, auditoría de escritos originales/duplicados e integración de consumidor aprobadas.
- No se adquirió ni procesó corpus externo. Cross-area contractual global #47464355540 seguía pendiente.


## 2026-12-05 — corrección del guard de índices en RUNTIME-30

- **Commit:** `b7653fedfd697568c39111c495a83bd1312fcc09` — `fix(runtime-30): guard indexed clause lookup`.
- Se corrigió el recorrido de spans de cláusula en `src/language-morphosyntax-relations.ts`: con `noUncheckedIndexedAccess`, el elemento leído por índice podía ser `undefined`; ahora se comprueba antes de consultar sus offsets. No cambia las etiquetas sintácticas ni genera evidencia nueva.
- **CI Área 1 #47464052607:** SUCCESS; TypeScript/build, benchmark, auditoría de los paquetes propios y muestras originales PASS; suite **2.146/2.146**, cero fallos.
- **Matriz Node.js 26:** Ubuntu, macOS y Windows **3/3 SUCCESS**, incluidos los controles Unicode y runtime multilingüe.
- **Regresión/política #47464052567:** **151/151** pruebas sintéticas PASS; guards de licencia/política PASS. **Reference-only #47464052526:** **16/16** verificaciones de política PASS y suite Área 1 **2.146/2.146**.
- No se invocaron adquisiciones, importación, evaluación ni entrenamiento de corpus externo; los pasos relacionados quedaron omitidos por la política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`.
- **Límite:** estas pruebas confirman compilación y comportamiento automatizado, no comprensión humana ni aceptación gold de los 30 idiomas. Se mantiene pendiente validación independiente por hablantes competentes.

### 2026-12-05 — alineación de conector con tokens sintácticos

- Se añadió connectorTokenIds y connectorTokenAlignmentStatus al perfil de clauseEvidence.
- Estados: not-present, exact-token, multi-token-span, partial-token-overlap y outside-token-spans.
- Un conector multi-token se acepta solo cuando cubre por completo los tokens y coincide con sus límites externos. Un span que corta un token queda parcial y emite warning; no se corrige ni normaliza el texto.
- Runtime actualizado a schema 1.8.0 / engine 0.6.26; perfil de relaciones a schema 1.5.0 / engine 0.5.0.
- Se añadieron pruebas para conector de un token, conector multi-token y span parcial dentro de una palabra, además de la comprobación E2E del conector temporal.
- CI de esta actualización pendiente. No reutilizar el PASS previo de 2.146/2.146 como aceptación del cambio de alineación de tokens.

 
## 2026-12-05 — RUNTIME-30: conectores coordinantes alineados entre cláusulas

- **Implementación:** commit `e94d2fb02a547814a8ad73f3cdd8fe459cc009e0` — `feat(runtime-30): align coordinating connectors between clauses`.
- El alineador distingue `between-clauses` cuando el span de un conector queda completamente en el espacio entre la cláusula precedente más cercana y la siguiente. `connectorClauseIndexes` conserva ambos índices, ordenados según el texto fuente. No se infieren dependencias ni semántica: se preservan solo las etiquetas y spans ya anotados.
- Los estados previos se conservan: `within-clause`, `partial-clause-overlap`, `outside-annotated-clauses` y `not-present`. Solapamientos parciales continúan produciendo perfil parcial.
- Perfil morfosintáctico: schema **1.5.0**, engine **0.6.0**; runtime documental engine **0.6.26**.
- Nueva regresión propia: «Mara sings and Elias dances», con `and` en el hueco entre los spans de cláusula [0,10) y [15,27); el resultado esperado es `between-clauses` y los índices [0,1]. Pasó como test **764**.
- **Corrección de tests:** commit `77fc30e1183a033f83a48ee925ea2c8b3d010032`, que actualiza dos expectativas antiguas del engine documental de 0.6.25 a 0.6.26.
- **CI Área 1 #47465467247:** SUCCESS; suite 2.149/2.149, benchmarks, auditorías y muestras originales PASS. Node.js 26 Ubuntu/macOS/Windows 3/3 SUCCESS.
- **Regresiones/política #47465467225:** 151/151 y 16/16 PASS. **Reference-only #47465467218:** suite 2.149/2.149 y política 16/16 PASS.
- **Integración global #47465467257:** SUCCESS; Área 1 2.149/2.149, Área 2 1.292/1.292, Área 3 2.718/2.718 y pruebas cruzadas 31/31; cero fallos.
- No se descargó, procesó ni entrenó corpus externo. La política reference-only permanece vigente. La aceptación lingüística independiente continúa pendiente: 0/30 bases y 0/97 variantes gold certificadas por hablantes competentes.

2026-12-05 — Se reconciliaron README e índice RUNTIME-30 con OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03; se retiraron afirmaciones de adquisición Tatoeba activa y autorización licenciada supersedida. Commits: 7d2035e, 25b689a, a5badbe. Solo documentación; CI pendiente.


## 2026-12-05 — RUNTIME-30: regresión end-to-end de cinco capas en 30 idiomas

- **Cambio de código:** se añadió `tests/language-document-multilayer-30-integration.test.mjs`. La prueba carga, mediante los cinco loaders verificados, recursos sintéticos propios para morfología, sintaxis, significado contextual, marcos/roles semánticos y pragmática; después ejecuta los 30 idiomas base por la API pública `processLanguageDocument`.
- **Cobertura exigida por idioma:** perfiles morfológico, sintáctico, morfosintáctico, contextual, de roles semánticos y pragmático; coincidencia de la plantilla sintáctica, resolución contextual, mapeo explícito de rol y offsets UTF-16 de origen. La prueba no acepta una ejecución rechazada ni recursos sin pasar por los loaders de integridad/revisión.
- **Integración de CI:** `npm run verify:runtime-30` incluye ahora la nueva suite. El ejecutor global de pruebas la descubre automáticamente al ser un archivo `.test.mjs`.
- **Naturaleza de la evidencia:** son fixtures de contrato originales/sintéticos, no ejemplos adjudicados ni corpus humanos. Los revisores usados por los paquetes de test son identidades sintéticas de prueba; no representan revisión real de hablantes. Este caso demuestra cableado técnico y no eleva la aceptación lingüística de 0/30.
- **Documentación corregida:** `docs/EXTERNAL_CORPUS_TRAINING_POLICY.md` queda expresamente marcado como histórico/supersedido y alineado con `AGENTS.md` y `PROJECT_PERMISSIONS.md`. No se adquirió, importó ni procesó corpus externo.
- **Validación:** commit preparado; CI y ejecución local pendientes. Como el entorno de esta sesión no pudo clonar GitHub para ejecutar npm localmente, no se declara PASS hasta observar el workflow sobre este commit.
- **Siguiente paso:** corregir cualquier fallo que informe la suite; comprobar build/typecheck, workflow Área 1, matriz multiplataforma y prueba transversal; mantener revisión lingüística independiente y aprobación gold como gates separados.

2026-12-05 — RUNTIME-30: se endureció segmentExtendedGraphemes para rechazar UTF-16 malformado (surrogates altos/bajos aislados) y presupuestos de grafemas no enteros/negativos antes de calcular offsets. Se añadieron regresiones específicas; la suite UAX #29 oficial permanece intacta. CI específica RUNTIME-30 #47480567314 y suite completa Área 1 #47480567275: SUCCESS. La integración transversal #47480803157 también aprobó type-check/build, suites de las tres áreas y pruebas reales entre áreas. No se modificó ni adquirió corpus externo.

## 2026-12-05 — restauración de política reference-only y verificación RUNTIME-30

- Se detectó una deriva de política en `PROJECT_PERMISSIONS.md`, `AGENTS.md` y `1/scripts/external-corpus-policy.mjs`: la revisión previa había introducido una autorización para adquirir y entrenar con textos CC0/dominio público, incompatible con la política vigente del propietario.
- Se restauró `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`: consulta externa lícita exclusivamente como referencia; prohibidos descarga, importación, copia, almacenamiento, procesamiento, evaluación, entrenamiento y derivados de corpus externos, sin excepción CC0/PD.
- El guard central ahora rechaza cualquier fuente externa y cualquier intento de autorización de entrenamiento.
- Se reemplazaron las pruebas de la autorización CC0 por pruebas que exigen bloqueo universal, incluidas fuentes etiquetadas CC0 y dominio público.
- Commits: `0e2f068a`, `0a7c7973`, `17481256`, `695c4e65`, `a51e7844`, `fe51d79f`.
- CI: verificación Common Voice/reference-only `47482619876` PASS; lanzadores Windows `47482619977` PASS. Verificaciones de regresión y política posteriores a `fe51d79f` en cola/ejecución al registrar esta entrada. No se adquirieron ni procesaron corpus externos.

## RUNTIME-30 — incremento de integridad y rendimiento (2026-12-05)

- 2026-12-05 — `findOccurrences` ahora registra unidades UTF-16 ya ocupadas con una máscara compacta para resolver solapamientos en lugar de ejecutar `found.some` sobre todos los resultados previos. Se mantiene el orden de prioridad por longitud de superficie y se añade una regresión de `bank account` frente a `bank`. Commits: `fd8fe4e7`, `4a26b274`. Validación CI del HEAD final pendiente.

 
## 2026-12-05 — RUNTIME-30, cinco capas en desarrollo simultáneo

**Ámbito de esta tanda:** exclusivamente `1/` RUNTIME-30. Las cinco áreas de desarrollo se trabajan en paralelo dentro del runtime.

1. **Morfología y sintaxis.** `language-morphosyntax-relations.ts` preserva en cada arista de dependencia los análisis morfológicos explícitos del predicado VERB/AUX (UPOS y FEATS presentes: Tense, Aspect, Mood, VerbForm, Voice, etc.). Estados conflictivos/ambiguos/no disponibles se conservan; no se rellenan rasgos ausentes.
2. **Significado contextual.** `language-semantic-context.ts` acepta `maxCueDistanceUtf16` opcional y validado (1–4096), busca la pista elegible más cercana y descarta contexto distante. La falta de evidencia mantiene abstención.
3. **Relaciones gramaticales y semánticas.** `language-semantic-relations.ts` conserva todos los análisis morfológicos del argumento en cada rol semántico (lema, UPOS, FEATS, referencias de entrada/recurso), incluidos homógrafos, ambigüedad y conflicto.
4. **Ambigüedad, idiomatismos, pragmática y matices culturales.** `language-pragmatics.ts` usa una ventana contextual opcional; conserva expresiones candidatas cuando falta evidencia, empates ambiguos, literal/figurado, registro y nota cultural ligada a la variante.
5. **Validación independiente.** `scripts/runtime-30-human-validation-intake.mjs` y sus tests establecen el formato para 30 idiomas × 5 dimensiones, dos revisores independientes, evidencia de competencia/variante y adjudicador distinto. Estado deliberadamente no certificado hasta autenticar externamente identidades y credenciales. Aceptaciones gold acreditadas: 0/30.

**Corpus real autorizado:** política `OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05`; lista cerrada en `data/external-corpus/authorized-literature-sources-v1.json` con 27 obras CC0 1.0 fijadas a commit, dos obras Project Gutenberg PD-US y un escaneo original indonesio PD de 1918. Tatoeba, Common Voice, UD y todas las fuentes genéricas no listadas siguen bloqueadas. OCR indonesio marcado como no revisado.

**Adquisición/entrenamiento:** `scripts/acquire-train-approved-literature-runtime30.mjs` verifica la lista/licencias/procedencia, descarga en memoria, ejecuta RUNTIME-30 sobre texto real, conserva solo perfil estadístico de n-gramas hasheados y reporte con hashes/métricas; texto bruto no se guarda ni se sube. El workflow privado está en `.github/workflows/area-1-runtime30-licensed-literature-training.yml`.

**Pruebas confirmadas en esta tanda:** TypeScript build y los guards/pruebas del permiso estrecho, extractores e intake humano pasaron en CI para la revisión más reciente. El workflow de adquisición real está en ejecución/reintentándose tras corregir errores de muestreo, ruta privada y validación de idioma; hasta su resultado final no se registra ningún idioma como adquirido/entrenado en 30/30. Los intentos anteriores fallidos se conservaron como fallos, no se presentaron como éxitos.

**Límites:** los tests propios/sintéticos verifican contratos; los textos descargados verifican ingestión y reconstrucción, no verdad lingüística. El perfil de caracteres no es un LLM ni demuestra comprensión morfológica, sintáctica, semántica, pragmática o cultural. Los paquetes de datos propios listados en `own-language-packs/registry.json` siguen `tracking-only` y con revisión pendiente; no se cargan como recursos aprobados.

**Próximos pasos paralelos:** terminar adquisición/entrenamiento real y revisar hashes/métricas; cruzar fragmentos reales con recursos aprobados cuando exista evidencia de revisión; ampliar pruebas de flexión, orden, argumentos, polisemia, modismos y pragmática por variante; generar casos Gold y obtener dos revisiones competentes y una adjudicación externa por idioma y dimensión.


## 2026-12-06 — robustez de adquisición externa RUNTIME-30

- Se revisaron los logs del entrenamiento real: el ciclo llegó a adquirir y validar fuentes de **23 de los 30 idiomas**, pero se detuvo al agotarse tres intentos de red para una obra indonesia (commons-id-si-djamin-dan-si-djohan-1918). No se trató de un fallo de licencia ni se contabilizó como entrenamiento completo; la ejecución anterior #47723769826 había terminado correctamente en su revisión de código anterior.
- Se amplió la política de reintentos transitorios de descarga de 3 a **5 intentos acotados**, con esperas de 250, 500, 1000 y 2000 ms. Las respuestas HTTP permanentes (por ejemplo 404), hosts, redirecciones, licencias, tamaños y hashes mantienen sus validaciones estrictas.
- Se actualizó la prueba de agotamiento para exigir exactamente cinco intentos y el backoff esperado.
- Commits en main: 760ae693285ac082aeee36a19e76a74c80dc6469 (adquisición) y 9f8cb7ad29fcac4ba38ac82554f630e4b9434bc3 (regresión).
- Se solicitó además reintentar el job de adquisición que falló por red; esa nueva tentativa seguía ejecutándose al registrar esta entrada. La nueva política debe pasar CI y un ciclo completo antes de considerarse validada.
- Alcance: mejora la resiliencia de adquisición; no relaja la allowlist ni permite omitir obras fallidas. El entrenamiento solo se declara completo si todas las fuentes exigidas pasan validación y los motores terminan sus métricas.


## 2026-12-07 — validación de semilla y reproducibilidad del motor neuronal

- El motor propio de siguiente grafema inicializa sus parámetros con un PRNG determinista basado en `seed`. La implementación convertía el valor a entero mediante operadores bitwise, pero no comprobaba que la entrada fuese un entero seguro; esto permitía valores inválidos que podían comprometer la reproducibilidad o producir metadatos incompatibles con el validador del checkpoint.
- Se añadió un rechazo explícito antes de la inicialización si `seed` no satisface `Number.isSafeInteger`. La prueba cubre `NaN`, infinito positivo, decimal y entero mayor que `Number.MAX_SAFE_INTEGER`.
- Commits: `5bf89f5cebf27081a74d00b2cf5f83e3ef9495b3` (código) y `0dee7d5490493d417dbe882101e883c06bfd2b72` (prueba).
- El build y la suite `test:runtime30:engines` deben ejecutarse en CI para cerrar la validación; no se declara la corrección verificada hasta entonces.
- La ejecución privada de adquisición/entrenamiento #47733994670 seguía activa en el último chequeo, con checkout anterior a este cambio. No puede validar este commit ni se publican métricas nuevas mientras no termine.
- Se mantiene el criterio de separar entrenamiento autosupervisado de evaluación lingüística: la pérdida de siguiente grafema mide la tarea de predicción, no comprensión semántica, sintáctica o pragmática.


## 2026-12-07 — primer ciclo completo de entrenamiento real y corrección de cobertura del vocabulario neuronal

- Ejecución completada: [GitHub Actions #47723769826](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723769826), commit `f3927a6ddef8754734d7e9dde56c91e52a52d9fa`. El job de adquisición, entrenamiento y verificación terminó en `success`.
- Adquisición: 136 entradas del registro autorizado, repartidas entre los 30 idiomas base; se adquirieron y validaron fuentes para 30/30 idiomas. El entrenamiento utilizó 1.632 documentos/secuencias (12 bloques por cada entrada del registro), con particiones de entrenamiento y holdout separadas por segmentos.
- Motor estadístico: perfil privado generado con 9.564 registros de entrenamiento; SHA-256 del perfil `1314add8b2c37bf4495d299e2aeaacfbedbd51567fdcc30274ea6f07a0db908c`.
- Motor neuronal propio: 1.426.353 ejemplos, 30 idiomas, una época, ventana contextual de 8 grafemas; pérdida de entrenamiento 2,4010 y NLL de holdout 2,6584 sobre 2.907.088 ejemplos. Checkpoint neuronal: 64.705 bytes, SHA-256 `04f315b182a3943f247b0665048d03f3461414138047c108b103f5852a2c4b02`.
- Motor lingüístico especialista: 1.632 documentos, 30 idiomas y nueve objetivos autosupervisados (morfología, sintaxis, relaciones gramaticales, semántica, relaciones semánticas, pragmática, pragmática cultural, idiomatismos y ambigüedad). Checkpoint: 13.200.872 bytes, SHA-256 `467121f62cb3bf654e844a7126e1afe95062f20379bdfaff229f17b4ceaa3d35`.
- Integración: el reporte de la ejecución registró `trained-and-runtime-verified`, los tres motores ejecutados para los 30 idiomas base y cero fallos de motor por idioma. Esto verifica el circuito técnico, no comprensión gold ni exactitud lingüística humana.
- Brecha de cobertura descubierta: el modelo usaba `maxVocabulary:128`. La cobertura de caracteres distintos en holdout fue especialmente baja en chino (0,35%), japonés (0,8%) y coreano (0,7%); Tamil 15,1% y tailandés 13,3%. Esto demuestra que 30/30 idiomas entrenados no significa cobertura suficiente de sus sistemas de escritura.
- Corrección aplicada en main: el límite del vocabulario de entrenamiento del pipeline se elevó de 128 a 4.096 entradas, manteniendo el límite de 2.000.000 de ejemplos y el entrenamiento equilibrado por fuente. El reporte ahora registra el límite y el tamaño real del vocabulario. Se añadieron aserciones de regresión. Commits: `e8d885b1c17d27b0b2e8a023be21005787f4f959` y `8329ecf9f17567445f35603bfa0e18cc3fead4a8`.
- Validación de esta corrección: pendiente del CI y del siguiente ciclo de entrenamiento real; no atribuir al checkpoint anterior la nueva capacidad de vocabulario.
- Privacidad y persistencia: el bundle de 68.909.204 bytes se creó en el directorio temporal privado y fue eliminado al finalizar el job; el log confirma que los secretos de almacenamiento privado no estaban configurados. Por tanto, el ciclo demostró entrenamiento y creación de checkpoints privados efímeros, pero **no persistencia remota duradera ni continuación entre ejecuciones**. Mantener esta limitación visible hasta configurar y probar el almacén cifrado.
- Los 30 idiomas base no equivalen a las 97 variantes: la ejecución no certifica entrenamiento por variante regional. La validación gold independiente sigue ausente.
