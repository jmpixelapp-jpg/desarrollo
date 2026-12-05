> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Esta área no espera el cierre de RUNTIME-30 para iniciar/continuar DATA-30, y el gate DATA-30 no puede ordenar a Área 3 que detenga su desarrollo independiente. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, no el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Cualquier mandato histórico que diga “solo después de la puerta RUNTIME-30” o “primero DATA-30 y después comprensión” queda sustituido como regla de inicio. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

> **NOTA OPERATIVA VIGENTE — 2026-12-04:** este plan contiene registros históricos de estados y prioridades anteriores. Ninguna frase histórica que diga “no iniciar interpretación”, “COMPRENSIÓN-30 bloqueada” o “primero DATA-30 y después comprensión” es una instrucción vigente. Área 2 desarrolla DATA-30 simultáneamente con Áreas 1 y 3; los gates son criterios independientes de aceptación. Véase [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

# DATA-185 — actualización vigente del plan (5 de diciembre de 2026)

## Entrega en desarrollo

- El propietario amplió a DATA-30 el uso de las 30 obras exactas de la allowlist cerrada CC0/dominio público, para adquisición y entrenamiento auxiliar separado.
- Adaptador ejecutable: `scripts/train-approved-literature-data30.mjs`; comando `npm --prefix 2 run train:approved-literature-data30`.
- Workflow: `.github/workflows/area2-data185-approved-literature-training.yml` (build, suite Área 2, adquisición real, observación, perfil estadístico y artefactos privados sin texto bruto).
- Cobertura prevista: 30 idiomas base; solo se cuentan locales explícitos de cada fuente. No cubre los 97 tags regionales ni sustituye escritos originales del proyecto.
- Estado: implementación y documentación en rama/PR; adquisición real y CI pendientes de confirmación.

## Próximas prioridades ejecutables

1. Ejecutar el workflow DATA-185 y confirmar 30/30 fuentes exactas, hashes, derechos y estado OCR indonesio.
2. Revisar el perfil estadístico y métricas por idioma; etiquetar el holdout como diagnóstico de la misma obra, nunca gold.
3. Continuar la adquisición/preparación del corpus original del proyecto en 30 idiomas y 97 tags, sin mezclar materiales externos.
4. Operativizar los 194 slots de literatura/diálogo humanos propios con autoría, derechos, privacidad, firmas y revisión independiente.
5. Obtener textos regionales explícitos solo mediante permisos/revisión por obra; nunca inferir variante por el idioma base.
6. Mejorar integridad UTF-8/Unicode, presupuestos, deduplicación, estructura, citas, números, puntuación y trazabilidad de los observadores.

## Fuentes que siguen bloqueadas

Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, PleIAs/Common Corpus, Wikisource y cualquier fuente no incluida exactamente en la allowlist de 30 obras. Los pipelines genéricos históricos no se reactivan.

---

# Área 2 — estado de adquisición y siguientes brechas (5 de diciembre de 2026)

## DATA-153 — registro histórico de Tatoeba CC0 (no reutilizable bajo la política vigente)

- Workflow #47256618418 terminó `success`; descargó el export oficial CC0, admitió 86.952 documentos de 20/30 idiomas y rechazó 475.361 por idioma fuera del catálogo, posible correo/teléfono o texto demasiado corto.
- Solo cinco idiomas alcanzaron perfil entrenable (`bn`, `en`, `fr`, `ru`, `uk`). Quince quedaron por debajo de volumen y diez no tuvieron documentos.
- Evaluación del holdout del mismo export: top-1 provisional 98,3586% sobre 8.651 documentos. No es gold ni validación independiente.
- El artefacto #15805571372 retiene durante 90 días solo el informe agregado y el perfil derivado; no contiene el export, texto fuente ni JSONL preparado.
- Evidencia y desglose: [DATA-153](docs/DATA_153_TATOEBA_CC0_AUXILIARY_ACQUISITION_2026-12-04.md).

## DATA-150 — cola humana por variante exacta, INTEGRADA

- PR #314 integrada en `main`, commit `a9bb4297948d2b5eb3d3028e408d8e88195905b9`.
- La cola verifica 97 tags exactos y 194 slots separados (literatura y diálogo); expone `tagProgress` y `languageProgress`, además de CSV agregado de 97 filas.
- Estado real del workspace auditado: 0/194 documentos humanos recibidos y 194/194 pendientes. La cola no inventa textos, autores, revisiones ni firmas.
- Ficha: [DATA-150](docs/DATA_150_EXACT_TAG_HUMAN_INTAKE_PROGRESS.md).

## DATA-151/152 — Wikisource por tag exacto 30/97, INTEGRADO

- PR #319 integrada en `main`, commit `964189e3190e14a8f3ad44beacd9508094fed7c4`.
- Importador y auditor admiten los 97 tags exactos; cada tag regional exige revisión humana por obra/tag, y los recibos separan derechos de obra y licencia de transcripción.
- Antes de integrar, Área 2→3 #47256099023 e integración transversal #47256098937 aprobaron build, suites e integración. La ejecución posterior de main #47256618343 terminó globalmente cancelada por un push concurrente, aunque sus 16 pasos de trabajo concluyeron correctamente.
- No se han recibido obras Wikisource con manifiesto de derechos y revisión regional válidos; la cobertura real de esa fuente permanece en 0. No se cuenta un test de fixtures como adquisición.
- Ficha: [DATA-151/152](docs/DATA_151_152_WIKISOURCE_EXACT_TAG_COVERAGE.md).

## Prioridades ejecutables históricas

Las acciones de adquisición Tatoeba descritas en DATA-153 no están vigentes: el dataset permanece bloqueado por la política actual. Las prioridades operativas actuales están recogidas en DATA-185, al inicio de este plan.

---
---

# DATA-131 — auditoría de integridad literal de unidades del texto fuente

**Fecha:** 3 de diciembre de 2026  
**Estado:** implementación en una rama basada en el main actual; nueva CI pendiente.

## Cambio ejecutable
- Ejecuta observeNarrativeTextUnits sobre cada registro de data/original-written-*.jsonl.
- Verifica spans UTF-16 válidos y contiguos, superficies idénticas a text.slice(start,end), reconstrucción literal, ordinales, puntos de código y listas candidatas derivadas.
- Resume incidencias y tipos por 30 idiomas y 97 tags sin publicar texto, IDs ni hashes individuales.
- Comando: npm --prefix 2 run audit:source-unit-integrity.

## Evidencia previa del mismo código y pruebas
- Área 2→3 #47205421433: success; Área 2 1.172/1.172; inventario real 30/30 idiomas, 97/97 tags, cero documentos inválidos; Área 3 2.487/2.487; integración 2→3 16/16.
- Transversal #47205421613: success; Área 1 2.111/2.111, Área 2 1.172/1.172, Área 3 2.487/2.487; QA 30/97 e integración 23/23.
- No se modifica README para evitar conflicto con la matriz DATA-130 paralela. Revalidar ambos workflows en el HEAD actual antes de integrar.

## Criterios de aceptación
1. Las pruebas detectan huecos/solapamientos, superficies alteradas, ordinales, contadores y listas inconsistentes.
2. Las muestras de los 30 idiomas reconstruyen exactamente la fuente.
3. Auditoría real 30/30 idiomas y 97/97 tags; cero documentos inválidos.
4. Build, suites de Áreas 2/3, QA e integraciones verdes sobre el HEAD actual.
5. La salida excluye textos, IDs documentales/de fuente y hashes individuales.

## Límites
El resultado certifica integridad mecánica, no calidad nativa ni comprensión. No altera corpus, gates, datos externos o runtime; COMPRENSIÓN-30 sigue bloqueada hasta cumplir la prioridad de adquisición DATA-30.
---

# DATA-114 — cola de revisión CJK con evidencia por tag — INTEGRADO (3 de diciembre de 2026)

## Entrega integrada en main
- PR #113 fusionada: commit `be26e85ad022cd92d4b40ded335a1d35cf654001`; PR #112 cerrada como propuesta sustituida.
- El minero conserva `languages` y añade `byTag` para los 13 tags CJK del catálogo.
- La cola mantiene candidatos y evidencia train/holdout por tag, canales n-grama e ICU independientes y estados `pending-native-linguistic-review`.
- Se verificó que los 13 tags suman 415 documentos y que los subtotales concilian con zh 283, ja 66 y th 66.

## Resultado real de elegibilidad
- Agregado por idioma: 43 candidatos n-grama y 179 ICU whole-word.
- Umbrales aplicados por tag: 16 menciones elegibles n-grama y 21 ICU whole-word, sumadas por tag/canal. No son candidatos únicos combinados.
- Per-tag: `ja` 0/0, `ja-JP` 4/4, `th` 10/8, `th-TH` 2/0, `zh` 0/4, `zh-CN` 0/1, `zh-Hans` 0/1, `zh-Hans-CN` 0/2, `zh-Hant` 0/0, `zh-Hant-HK` 0/0, `zh-Hant-TW` 0/0, `zh-HK` 0/1, `zh-TW` 0/0 (n-grama/ICU).
- La diferencia entre agregación por idioma y por tag demuestra que parte de la recurrencia solo alcanza umbrales al mezclar variantes; no debe atribuirse a cada locale.

## Validación
- Área 2→3 #47160757751: `success`; Área 2 1.143/1.143; Área 3 2.303/2.303; integración 16/16.
- Transversal #47160757639: `success`; Área 1 1.965/1.965; Área 2 1.143/1.143; Área 3 2.303/2.303; integración 23/23.
- Informe persistido: `reports/data114-cjk-candidate-review-by-tag-ci.json`.

## Límites
No se inserta léxico automáticamente; candidatos aprobados = 0. Toda superficie queda pendiente de revisión nativa. Los textos originales son asistidos por IA, no humanos certificados ni gold. No cambian DATA-30 ni G-DATA-30/G-EXTRACT-30.

---
# DATA-112 — métricas por tag para auditoría de adquisición (3 de diciembre de 2026)

## Implementación integrada en main
- PR #110 fusionada: commit `747cbfa47ba903029b964e9d43fd6a4beb23ffbf`.
- `audit-owned-written-corpus.mjs` añade `acquisition.byTag` para los 97 tags y mantiene el agregado por idioma base.
- Cada fila incluye documentos completos/parciales, puntos de código, grafemas, unidades, grafemas no resueltos y discrepancias de escritura/dirección; también aparecen tags vacíos con cero.
- Regresión `owned-written-corpus-by-tag.test.mjs`: separa `en`, `en-US` y `es`, comprueba métricas, parcialidad y privacidad.
- CI Área 2→3 #47152544617: `success`; Área 2 1.142/1.142, Área 3 2.303/2.303, integración 16/16.
- CI transversal #47152544658: `success`; Área 2 1.142/1.142, Área 3 2.303/2.303, integración 23/23.
- Pendiente de operación: ejecutar `npm --prefix 2 run audit:owned-written-corpus:acquire` en el inventario integrado para producir el informe de métricas reales por tag. Los tests usaron una fixture controlada, no el conjunto completo de 2.989 escritos.

## Límites
No se añadieron escritos ni se modificó DATA-30, los lexicones, los gates, los datos externos o las áreas 1/3. Las métricas no certifican naturalidad, comprensión ni revisión nativa.

---
# DATA-109 — adquisición global y minería CJK v5 — CERRADO TÉCNICAMENTE (3 de diciembre de 2026)

## Resultados confirmados en main
- Auditor estructural y de adquisición: 2.989/2.989 escritos completos; 0 parciales, 0 discrepancias de escritura/dirección; cobertura de 30 idiomas/97 tags. Totales: 973.074 puntos de código, 930.195 grafemas, 329.996 unidades y 46.124 grafemas no resueltos.
- Minería CJK sobre 415 escritos: zh 283 (233 train/50 holdout), ja 66 (58/8), th 66 (46/20).
- Elegibles en canales independientes: n-gramas zh3/ja10/th30; palabras completas ICU zh146/ja10/th23. No son recuentos únicos combinados y no se insertan automáticamente en el léxico.
- Auditorías externas: recibo Tatoeba reconciliado con el registry actual. Common Voice v27 parser verificado para `validated_sentences.tsv`; no se afirma descarga o importación de frases.

## Validación
- Commit: `434175ff5f34f6bd43c40068c9cb45251dacbd9e`.
- Área 2→3: [47128926440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926440) success.
- Cross-area: [47128926472](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926472) success.
- Informes: `reports/data109-owned-written-corpus-acquisition-ci.json` y `reports/data109-cjk-whole-word-mining-ci.json`.

## Siguiente trabajo P0
1. Reducir los 46.124 grafemas CJK no resueltos sin perder superficies/offsets; revisar zh 26.168, ja 6.746 y th 13.210 por separado.
2. Ampliar Common Voice solo cuando estén disponibles los paquetes CC0 por locale; el parser ya existe, los datos descargados/importados siguen en 0.
3. Obtener/revisar material humano auténtico y gold por variante, separado por idioma y familia.
4. Revisar manualmente la cola CJK `reports/cjk-residual-candidate-review-queue-2026-12-03.json`; clasificar cada superficie (palabra, nombre propio, fragmento, variante regional o ruido) antes de cualquier cambio en lexicones.
5. Regenerar de forma reproducible la cola completa desde el minero v5 con `npm run mine:cjk-residual-candidates:with-review-queue`; revisar el solapamiento n-grama/ICU por superficie y registrar veredictos humanos por idioma.

## Límites de aceptación
Los 2.989 escritos son originales propios asistidos por IA, no escritura humana certificada ni gold. El resultado 2.989/2.989 indica procesamiento del extractor, no validez lingüística. `G-DATA-30 = 0/30` y `G-EXTRACT-30 = 0/30`; no comenzar la interpretación de producto ni promover candidatos CJK automáticamente.

---
# OBS-MIX-01 — extracción de mezcla de escrituras por unidad (3 de diciembre de 2026)

## Entrega técnica
- Añadido `mixedScriptUnits` a la salida del observador de superficie 0.7.2.
- Cada resultado conserva ordinal/tipo de unidad, span UTF-16, excerpt literal, scripts en orden, recuento por escritura y transiciones.
- Se ignoran puntuación, espacios, números, símbolos y marcas heredadas; la salida no decide si la mezcla es préstamo, cita, transliteración o cambio de idioma.
- Pruebas añadidas para Latin+Han con marca combinante/offsets y para escrituras distintas en palabras separadas.

## Estado y continuación
- Código y regresiones integrados en `main` mediante PR #103 (`b2689a8`); ambos workflows success, incluyendo suite Área 2/3 e integración 2→3 16/16.
- No se ha añadido texto al corpus ni se cambia DATA-30, RUNTIME-30, G-DATA-30 o G-EXTRACT-30.
- Siguiente: revisar resultado CI; después continuar la siguiente brecha ejecutable de adquisición por idioma/variante, priorizando las señales RTL, CJK, índicas y texto mixto según evidencia, sin abrir interpretación.

---

# DATA-105 — adquisición medida y frentes paralelos (3 de diciembre de 2026)

## Resultado verificable

- 97 escritos originales separados: 30 tags base + 67 regionales; tres párrafos por escrito.
- El preparador ejecutó `acquireSourceText` en 97/97; 0 parciales, 0 discrepancias de script/escritura y 0 de dirección.
- Deduplicación exacta frente a 2.862 documentos anteriores; 97 IDs de documento, 97 IDs de fuente y 97 textos únicos.
- Señales: 55.740 puntos de código, 53.271 grafemas, 18.228 unidades y 2.274 grafemas no resueltos (zh 1.366, ja 340, th 568).
- Minería CJK: 412 documentos (zh 282, ja 65, th 65); holdout por documento y sin inserción automática.

## Historial de CI — estado sin ambigüedades

- #47051966096: **failure global** en la suite de Área 2; la expectativa histórica de 399 documentos CJK quedó obsoleta al incorporarse DATA-105.
- #47052287520: **success**, Área 2 1.110/1.110, Área 3 2.303/2.303 e integración 2→3 16/16.
- #47052287547: **success**, integración transversal.
- #47052547768 y #47052547685: **success**, confirmación posterior del commit DATA-105.
- #47057301468: **success** en la integración de main sobre `7366e12e0cae8458fc7c47c9c2398c330aae7094`; este resultado no se extiende automáticamente a commits posteriores.

## DATA-106 — lote real en PR #97, todavía no integrado (3 de diciembre de 2026)

En la rama `area2/data106-cjk-and-commonvoice-intake` hay 97 registros originales de paisaje sonoro comunitario: 30 tags base + 67 regionales, tres párrafos cada uno. Inspección directa del JSONL: 97 filas, 97 tags/IDs de documento/IDs fuente/textos únicos y 46.337 puntos de código.

- **Adquisición:** #47055885876 success sobre `daac5b54ccce7ed3b0751f3cfcab4cd4f21eef95`: 97/97 completos, 0 parciales, 0 discrepancias de escritura/dirección, deduplicación frente a 2.959 documentos; Área 2 1.117/1.117, Área 3 2.303/2.303 e integración 2→3 16/16. Integración transversal #47055885927 success en el mismo SHA.
- **Revisión posterior de PR #97:** Área 2→3 #47056386936 success; transversal #47056386920 failure únicamente en el paso de suite independiente de Área 1. En el mismo job, build de Áreas 1/2/3, suite Área 2, auditoría QA, suite Área 3 e integración 2→3 pasaron. PR #97 sigue abierta y no fusionada.
- **Señales DATA-106:** 46.337 puntos de código, 44.254 grafemas, 14.854 unidades y 2.011 grafemas no resueltos (zh 1.214, ja 244, th 553). Son métricas de adquisición/segmentación, no comprensión semántica ni naturalidad dialectal.
- **Common Voice v27:** el catálogo confirma 27/30 idiomas base y 29 tags objetivo; faltan por confirmar `ko`, `no` y `th`. Estado: 0 paquetes descargados, 0 archivos locales, 0 frases importadas y 0 modelos. Los conjuntos oficiales se descargan exclusivamente desde Mozilla Data Collective; verificar CC0-1.0 para cada locale. Importar solo `validated_sentences.tsv`, columna `sentence`, de filas `is_used=true` con `clips_count>=1`; excluir audio y metadatos de participantes. Mozilla prohíbe intentar identificar hablantes o re-alojar los datos. Fuentes: https://commonvoice.mozilla.org/en/datasets y https://common-voice.github.io/common-voice-docs/en/datasets/.
- **CJK v3:** la PR propone ampliar la minería con partición documental y sin auto-inserción léxica. No reemplazar el estado de DATA-105 integrado en `main` hasta fusionar la PR #97 y validar su HEAD completo.

DATA-106 es trabajo real medido en una rama paralela, pero no se cuenta dentro del inventario integrado de `main` hasta la fusión. No modificar la rama de PR #97 ni duplicar sus textos desde esta línea de trabajo.

---

## Frentes simultáneos y sus límites

- **Adquisición original:** DATA-105 ya está medido. Continuar con nuevos lotes solo cuando sumen textos reales en los idiomas/tags y no dupliquen los abiertos.
- **CJK:** mantener 2.274 grafemas no resueltos como deuda explícita; evaluar candidatos con train/holdout documental y revisión manual.
- **Common Voice v27:** catálogo preflight de 27/30 idiomas y 29 locales; aún 0 paquetes/archivos/frases/modelos importados. La descarga de los paquetes oficiales sigue siendo bloqueo.
- **Tatoeba CC0:** 86.952 registros aceptados en 20/30 idiomas y cinco perfiles auxiliares; uso privado de entrenamiento, separado de DATA-30 y del producto.

## Procedencia

Todo escrito DATA-105 es original del proyecto asistido por IA: no humano certificado, no gold y no dialecto revisado por hablantes nativos. La adquisición completa solo valida el procesamiento técnico; no demuestra comprensión semántica. No elevar gates ni comenzar una nueva fase de interpretación por este resultado.

Comando: `npm --prefix 2 run prepare:original-oral-history-supplement-97`.
Ficha: `docs/DATA_105_ORIGINAL_ORAL_HISTORY_SUPPLEMENT_30_LANGUAGES.md`.
 
---

# Prioridad operativa — DATA-30, DATA-103 y DATA-104 (3 de diciembre de 2026)

1. Mantener adquisición real de escritos en 30 idiomas y 97 tags, en 2/.
2. DATA-103 ya validado en CI: 30/30 completos, 0 parciales, 0 mismatch; 21.026 codepoints, 20.077 grafemas, 7.058 unidades.
3. DATA-104 completado en CI: 67/67 tags regionales completos, 0 parciales, 0 mismatch, 2.795 documentos previos deduplicados; 47.615 codepoints, 45.643 grafemas, 16.025 unidades.
4. Minero CJK con DATA-103/104 validado: 399 documentos (273 zh, 63 ja, 63 th); candidatos 3/9/80. Mantener holdout documental y revisión manual, sin auto-inserción.
5. Mantener Tatoeba CC0 separado: 86.952 registros, 20 idiomas con datos, cinco perfiles con volumen suficiente; Common Voice requiere archivos CC0 locales de MCD.
6. No declarar fin de fase ni elevar gates por textos asistidos por IA o métricas de adquisición de superficie.

PR #95: https://github.com/jmpixelapp-jpg/desarrollo/pull/95

---
# Prioridad operativa — cierre DATA-30 (3 de diciembre de 2026)

1. Mantener adquisición ejecutable de escritos en 30 idiomas y 97 tags.
2. DATA-103 ya pasó: 30/30 completos, 0 parciales, 0 mismatch; 21.026 puntos de código, 20.077 grafemas y 7.058 unidades.
3. Confirmar el nuevo minero CJK con DATA-103: 389 documentos CJK (265 zh, 62 ja, 62 th), train/holdout documental y sin auto-inserción de vocabulario. CI de este cambio pendiente.
4. Mantener Tatoeba CC0 aislado: 86.952 registros, 20 idiomas con datos y cinco perfiles entrenados; 10 idiomas base ausentes y 15 con volumen insuficiente.
5. Incorporar Common Voice v27.0 solo después de descargar sus ficheros CC0 y medir cobertura real por tag.
6. No declarar 100 %, corpus humano o comprensión lingüística por éxito de adquisición técnica.

PR #95: https://github.com/jmpixelapp-jpg/desarrollo/pull/95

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
7. Mantener el reparto de responsabilidades: Área 2 avanza en adquisición/preparación; Área 3 desarrolla interpretación en paralelo. Coordinar contratos y entradas sin bloquear tareas independientes ni duplicar responsabilidades.

## Condición de cierre de hoy

Antes de finalizar el 3 de diciembre, dejar integrado en `main` todo cambio seguro y verificable que pueda completarse hoy. El cierre debe enumerar por idioma qué escritos se incorporaron, qué validaciones se ejecutaron, qué pruebas/CI pasaron y cuáles son los bloqueos concretos restantes. Si un criterio no está cumplido, declararlo pendiente: está prohibido marcar 30/30, 97/97, 100 % o fase terminada sin evidencia.

**La prioridad no es parecer ocupado ni producir otra planificación: es entregar corpus, preparación funcional, pruebas y evidencia reproducible.**

---

# CONTINUIDAD VIGENTE DATA-92 — ADQUISICIÓN ORIGINAL PARA 30 IDIOMAS / 97 TAGS (2026-12-02)

## DATA-92 — suplemento original de 97 escritos en CI

Se compusieron 97 diarios de dos párrafos, uno directamente para cada tag (30 base + 67 regionales), en un conjunto separado de DATA-30. El preparador comprueba esquema, unicidad y duplicados frente al corpus base, y ejecuta `acquireSourceText` en cada texto. CI success [47004086765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086765) / [47004086873](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086873): 97/97 completos, cero parciales, cero discrepancias de escritura/dirección; Área 2 1.075/1.075, Área 3 2.243/2.243, integración 16/16. El suplemento produjo 25.832 puntos de código, 24.649 grafemas y 8.809 unidades; 1.012 grafemas desconocidos y 193 tramos. Se mantiene separado del inventario DATA-30 de 1.940. Después, los 97 documentos atravesaron el DAG real `source-surface-acquisition` en siete lotes de hasta 16, respetando el tope de 250.000 nodos JSON por ejecución. CI [47005849456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849456) y workflow conjunto [47005849381](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849381), ambos success: Área 2 1.078/1.078, Área 3 2.243/2.243, integración 16/16. Se verificaron 30 idiomas/97 tags, perfiles, grafemas, estructura, unidades, citas, números, puntuación, spans UTF-16 y reconstrucción exacta, cero mismatch. No elevar RUNTIME-30/G-EXTRACT-30 automáticamente.

Ficha: `docs/DATA_92_ORIGINAL_DIARY_SUPPLEMENT_30_LANGUAGES.md`.


## DATA-91 — japonés validado

Ocho candidatos (`確認`, `古い`, `小さな`, `いる`, `する`, `地図`, `場所`, `午前`) añadidos desde 40 escritos (`ja`/`ja-JP`), split 29 train / 11 holdout. Código 0.6.8. CI [47003171217](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171217) y [47003171281](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171281), success: Área 2 1.073/1.073, Área 3 2.243/2.243, integración 16/16. DATA-30 1.940/1.940 completos. `ja`: 3.193→2.943 desconocidos (−250; 646,88→596,23/1.000), tramos 1.056→1.045. Global 21.834 desconocidos, 4.348 tramos. Ficha `docs/DATA_91_JAPANESE_RESIDUAL_LEXICON_CANDIDATES.md`.

## DATA-90 — ampliación china validada

Doce candidatos añadidos a los tramos chinos residuales tras DATA-89; código 0.6.7. CI [47002939018](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47002939018) success: Área 2 1.070/1.070, Área 3 2.243/2.243, integración 16/16. DATA-30 1.940/1.940 completos. `zh`: 13.486→13.138 grafemas desconocidos (−348), 722,84→704,19/1.000; tramos 2.591→2.639. Global: 22.084 desconocidos, 4.359 tramos.

## DATA-91 — japonés en validación

Ocho candidatos (`確認`, `古い`, `小さな`, `いる`, `する`, `地図`, `場所`, `午前`) minados en 40 escritos propios `ja`/`ja-JP` (29 train / 11 holdout). Código 0.6.8; pruebas unitarias y DAG publicadas. CI y métrica integral pendientes; baseline `ja` 3.193/4.936 grafemas desconocidos y 1.056 tramos.


## DATA-89 — ampliación china validada

Se incorporaron 35 candidatos chinos desde 180 escritos (`zh` y ocho tags regionales), split 148 train / 32 holdout. Código 0.6.6; las tres regresiones pasaron. CI success: Área 2 1.067/1.067, Área 3 2.243/2.243, integración 16/16; adquisición 1.940/1.940 completa. `zh`: desconocidos 15.252→13.486 (−1.766), densidad 817,49→722,84/1.000; tramos 2.288→2.591. Global: 22.432 desconocidos, 4.311 tramos. Ficha `docs/DATA_89_CHINESE_PROVISIONAL_LEXICON_CANDIDATES.md`.


**Orden del propietario:** crear escritos originales en los 30 idiomas y 97 tags, procesarlos realmente en Área 2 y continuar cerrando brechas funcionales por escritura. Los datos son originales con asistencia de IA; no se anuncian como humanos ni gold.

**Corpus vigente DATA-77:** 1.940 escritos originales únicos, veinte por cada tag: 600 documentos de los 30 códigos base y 1.340 documentos de 67 variantes regionales. Cada tag incluye tres relatos cortos, tres descripciones, tres diálogos, tres cartas, una nota de campo, dos narraciones largas de tres párrafos, dos diarios, un parte de incidencia, un acta y un aviso público de dos párrafos.

**Adquisición medida DATA-83:** el preparador ejecuta cada documento por `acquireSourceText` y ahora publica agregados globales, por idioma base y por tag, sin texto ni spans. En la última CI del snapshot DATA-87 se midieron 539.444 puntos de código, 516.411 clusters de grafema, 2.910 párrafos, 8.073 candidatos de oración, 184.007 unidades de texto, 3.966 tramos sin resolver y 24.622 grafemas sin coincidencia léxica (47,68 por 1.000 grafemas); 323 spans citados, 1.426 candidatos numéricos y 14.600 marcas de puntuación. Los 1.940 documentos estuvieron completos, sin parciales, con 0 discrepancias de escritura/dirección.

**CI DATA-83:** [Área 2→3 run 46881460117](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46881460117): Área 2 1.057/1.057 pruebas, QA 30/97, Área 3 2.243/2.243 e integración 2→3 16/16, todo en success. La adquisición es evidencia técnica del funcionamiento de los extractores; no certifica lenguaje humano, comprensión, naturalidad o dialecto.

**Actualización DATA-84 — japonés:** se añadieron cinco candidatos léxicos extraídos de los escritos originales del proyecto y observados también en documentos holdout. En la auditoría completa, `ja` pasó de 1.122 a 1.085 tramos no resueltos (227,31 → 219,81 por 1.000 grafemas); el global bajó de 3.996 a 3.959. Área 2→3 run [46883418472](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46883418472): Área 2 1.058/1.058, Área 3 2.243/2.243 e integración 16/16, success.

**Actualización DATA-85 — japonés:** seis candidatos nominales más, recurrentes en el conjunto interno de entrenamiento y presentes en documentos holdout. La preparación integrada confirmó `ja` 1.085 → **1.056** tramos no resueltos (219,81 → **213,94** por 1.000 grafemas), tag `ja` 547 → 531 y `ja-JP` 538 → 525; el total global 3.959 → **3.930**. Text units 183.857 → **183.867**. Runs [46884393707](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46884393707) y [46884393666](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46884393666): Área 2 1.059/1.059, Área 3 2.243/2.243 e integración 23/23, todos success.

**Actualización DATA-86 — medida de texto desconocido:** Área 2 ahora cuenta tanto tramos como grafemas/puntos de código no reconocidos, usando offsets UTF-16 cruzados con clusters de grafema. Baseline posterior a DATA-85: 24.830 grafemas sin coincidencia (48,08/1.000). CI [46886251472](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46886251472), 1.060/1.060 pruebas de Área 2, 2.243/2.243 de Área 3 e integración 16/16.

**Actualización DATA-87 — chino:** `下午`, `维修`, `上午`, `確認` añadidos como coincidencias provisionales del corpus propio. En 1.940 textos completos, `zh` conserva 18.657 grafemas y reduce los no reconocidos **15.460 → 15.252** (−208; 828,64 → **817,49/1.000**), aunque los tramos suben **2.252 → 2.288** (+36) por fragmentación alrededor de coincidencias. Global: grafemas no reconocidos **24.830 → 24.622**, tramos **3.930 → 3.966**, unidades **183.867 → 184.007**. CI [46887072437](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46887072437), HEAD `983957604949ddc069980a0f54df9e3cc6b2f520`: Área 1 1.737/1.737, Área 2 1.061/1.061, Área 3 2.243/2.243, integración 23/23, success.
**Actualización DATA-88 — tailandés, CI confirmada:** cinco candidatos completos añadidos desde 40 escritos propios `th`/`th-TH` (32 train / 8 holdout FNV-1a): `ตรวจ`, `เวลา`, `บันทึก`, `เอกสาร`, `ข้อมูล`. El módulo `source-text-units.ts` está en 0.6.5 y las tres pruebas unitarias/DAG pasan. En 1.940 escritos completos, el desconocido tailandés bajó 6.177→5.753 (−424; 819,99→763,71 por 1.000); los tramos subieron 622→664 por fragmentación. Global: 24.622→24.198 grafemas desconocidos; tramos 3.966→4.008. CI [47001626089](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626089) y [47001626254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626254), ambos success; Área 2 1.064/1.064, Área 3 2.243/2.243 e integración 16/16.



**Siguiente trabajo ejecutable:**
1. Inspeccionar los 5.753 grafemas tailandeses que aún quedan sin reconocer; minar candidatos completos del corpus propio con división por documento (train/holdout), evitando sumar fragmentos arbitrarios.
2. Medir por separado grafemas desconocidos, densidad por 1.000 y tramos sin resolver; no presentar la fragmentación como una mejora.
3. Priorizar después zh y ja por volumen residual (15.252 y 3.193 grafemas desconocidos, respectivamente) y continuar la ampliación por idioma/tag, con pruebas de spans y del handler real.
4. Mantener CI para los 1.940 escritos mediante `acquireSourceText`, comprobando agregados globales y por idioma/tag.
5. Mantener separados RUNTIME-30, G-DATA-30 y G-EXTRACT-30. Los escritos originales asistidos por IA no son corpus humano ni gold.
6. Texto externo solo bajo DATA-78, con licencia verificada, para entrenamiento auxiliar privado aislado; nunca se mezcla con DATA-30, QA ni gold.

No iniciar interpretación narrativa mientras las puertas P0 sigan pendientes.
---

# PRIORIDAD REASIGNADA — DATA-30 (PREVALECE SOBRE EL HISTORIAL)

Carpeta 2 desarrolla por sí misma los perfiles, extractores, pruebas y flujo de adquisición de texto en los 30 idiomas. No existe dependencia de RUNTIME-30, recursos, código ni permisos de otra carpeta para avanzar dentro de 2/. Todo cambio de esta continuidad permanece en 2/. Ver [responsabilidad vigente](RESPONSABILIDAD_Y_PLAN_FASE_2_DATA_30.md) y [prioridad 30 idiomas](docs/PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md).

---

# Plan de trabajo — CARPETA 2 — INTELIGENCIA NARRATIVA Y BASE DE CONOCIMIENTO

Este plan es vivo. Marcar una tarea como terminada exige implementación comprobada, pruebas y documentación.

## PRIORIDAD MÁXIMA ACTUAL — HACER FUNCIONAR EL PROGRAMA EN LOS 30 IDIOMAS

La orden explícita del propietario es sumar los 30 idiomas de forma tangible y hacer que el programa procese texto real en ellos. Esta tarea tiene precedencia sobre el backlog secundario. Seguir el mandato completo de docs/PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md.

**PROFILE-30: 30/30 perfiles propios implementados** en DATA-40 y consumidos por los extractores de superficie/unidades. Esto no equivale a cobertura léxica, morfológica ni validación empírica integral. **G-EXTRACT-30: 0/30 integralmente acreditados** hasta incorporar corpus humano autorizado, anotación/revisión y métricas por idioma.

### Camino de entrega por idioma

Para cada idioma:
1. Identificar su escritura, variantes BCP 47 y particularidades que afecten adquisición.
2. Implementar reglas y procesamiento propio para la entrada de texto real.
3. Conectar el perfil al recorrido integrado del motor.
4. Extraer señales observables: script/mezcla, dirección aproximada, grafemas, offsets, estructura, unidades ortográficas, puntuación, citas y números; conservar unresolved/abstenciones.
5. Añadir pruebas individuales de contenido/escritura y pruebas de integración que ejerciten el recorrido real.
6. Ejecutar typecheck, build y suite; registrar commit y CI.
7. Solo entonces cambiar el estado de la capacidad que se haya demostrado; no convertir perfil ejecutable en cobertura lingüística integral.

### Orden de grupos

Latinos y vietnamita (en, es, pt, fr, de, it, nl, tr, pl, sv, id, vi, ro, cs, da, no); cirílico/griego (ru, uk, el); CJK/coreano (zh, ja, ko); RTL (ar, ur, fa, he); índicos (hi, bn, ta); tailandés (th). Cada idioma se valida individualmente; el grupo no se suma de una sola vez.

Priorizar una brecha funcional concreta por idioma/escritura en cada continuidad. No esperar resultados de otras carpetas. No incorporar contenido ni programas de terceros. Fixtures propios sirven para comprobar código, pero no son corpus ni gold.

G-DATA-30, G-EXTRACT-30 e interpretación permanecen como contadores independientes. RUNTIME-30 acredita implementación funcional básica, no validez lingüística empírica integral ni interpretación correcta.

## Objetivo y límites
## Misión exclusiva
Construir el subsistema que comprende y organiza lo que ocurre en la obra a partir de texto estructurado y evidencias. Debe recuperar información con precisión, mantener ambigüedades visibles y formar un conocimiento narrativo verificable.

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

## Prioridad rectora — 2-MULTI-30-DATA-FIRST-01

**Trabajo actual en paralelo:** continuar la obtención y preparación de datos en los 30 idiomas mientras Área 1 desarrolla RUNTIME-30 y Área 3 desarrolla COMPRENSIÓN-30. G-DATA-30 y G-EXTRACT-30 son puertas distintas de aceptación y de disponibilidad de entradas; no son condiciones para iniciar interpretación ni otros trabajos independientes.

## Regla transversal del propietario — desarrollo propio

El Motor Literario completo es desarrollo propio. Toda capacidad funcional se diseñará e implementará dentro de las áreas propietarias con código, algoritmos, recursos y pruebas propios. No añadir ni integrar programas, librerías, frameworks, SDK, APIs, servicios, motores, parsers, OCR, traductores, modelos preentrenados ni ejecutables de terceros. Node.js, TypeScript de compilación y GitHub/Actions son infraestructura declarada, no capacidades del producto. La política completa y sus excepciones de infraestructura están en `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`.

### Primera tarea de entrada — OWN-02-01

- [x] **MANIFIESTO:** inspeccionar `2/package.json`; no declara dependencias de runtime y declara TypeScript `^5.9.3` como única dependencia directa de desarrollo. Node.js `>=22.13.0` es plataforma.
- [x] **LOCKFILES EN 2/:** inspeccionar el árbol versionado; no hay lockfile en la carpeta. El árbol transitivo instalado permanece sin certificar por falta de lockfile.
- [x] **IMPORTS/PROCESOS/RED:** revisar los módulos TypeScript existentes; el barrido manual inicial cubrió 33 y los módulos nuevos añaden solo imports internos; no se encontraron imports externos, ejecución de procesos ni llamadas de red. Las expresiones `import("...")` halladas en un módulo son solo tipos TypeScript.
- [x] **PRUEBAS:** 43 archivos de prueba versionados (incluyen pruebas propias de superficie, grafemas, estructura y unidades); solo usan Node built-ins y módulos/helpers internos. `own-development-policy.test.mjs` automatiza controles de manifiesto, imports, cargas, procesos y red.
- [~] **DATOS/RECURSOS:** no hay corpus/modelos como archivos incorporados en el árbol de Área 2. Las tablas y frases embebidas en código todavía necesitan inventario de autoría, idioma, variante y revisión.
- [~] **UNICODE:** se encontraron usos de `Intl.Segmenter` en `entity-mentions.ts` y `reviewed-descriptive-references.ts`, y usos de `String.normalize`/case conversion en diez módulos. No son paquetes externos, pero son capacidades nativas del runtime y no algoritmos Unicode propios. OWN-02-02 continúa parcial: el segmentador propio inicial ya existe; quedan Unicode completo, normalización reversible y retirar Intl.Segmenter de los consumidores antiguos.
- [~] **CI/TRANSITIVAS:** no hay lockfile ni workflow propio bajo `2/`; no se puede certificar el árbol transitivo ni la ejecución CI del commit actual.
- [x] **INFORME:** hallazgos y límites registrados en `docs/AUDITORIA_PROPIEDAD_Y_RECURSOS_OWN-02-01.md`. No se instalaron, borraron ni sustituyeron paquetes.

**Resultado:** OWN-02-01 está parcialmente cerrada: no se identificó delegación funcional externa en el código inspeccionado, pero no se certifican transitivas, recursos embebidos ni algoritmos Unicode propios. La auditoría debe repetirse ante cambios de manifiestos/imports.

### Avance P0 — adquisición de superficie textual propia (DATA-02/03)

- [~] Implementar `src/source-surface-observations.ts`: recorrido propio de puntos de código del texto fuente, offsets UTF-16, superficie literal, escritura/categoría/dirección aproximada y conteos con presupuesto.
- [x] Exportar la API desde `src/index.ts` y añadir ocho grupos de pruebas sintéticas para los 30 códigos declarados, Unicode suplementario, marcas combinantes, RTL aproximado, parcialidad y entradas adversarias.
- [ ] Validar la clasificación con corpus propios reales y revisores competentes para cada idioma/variante; medir cobertura de rangos, puntos desconocidos y errores.
- [ ] Completar perfiles de escritura y variantes sin extrapolar reglas; mantener sin alterar el texto fuente.
- [~] Construir algoritmos Unicode internos (OWN-02-02): segmentador inicial propio añadido, pero mantiene cobertura de rangos limitada; quedan normalización/casado determinista y migración de consumidores que usan Intl.Segmenter/normalize.

**Límite:** el observador recibe un idioma declarado, no lo detecta; sus muestras de prueba son sintéticas; no segmenta grafemas/palabras ni obtiene léxico, morfología, sintaxis o interpretación. No abre G-EXTRACT-30: sigue 0/30 integralmente validado. Ficha vigente del observador integrado: `docs/SOURCE_SURFACE_OBSERVATIONS-0.3.0.md`.

### Avance P0 — segmentación propia de grafemas (DATA-02)

- [~] Implementar `src/grapheme-segmentation.ts`: segmentador interno con reglas seleccionadas para CR/LF, Extend/SpacingMark, ZWJ, Prepend, Hangul, RI, emoji y un subconjunto de conjunciones Indic.
- [x] Integrar `segmentNarrativeGraphemes` en `observeNarrativeSourceSurface`; la API de superficie devuelve puntos de código y clusters de grafemas con spans UTF-16.
- [x] Añadir doce grupos de pruebas para los 30 códigos declarados, marcas, emoji, Hangul, escrituras índicas, RTL, presupuestos, UTF-16 malformado y entradas inválidas.
- [ ] Ampliar las tablas internas y validar límites contra corpus propios reales y revisión lingüística por idioma/variante.
- [ ] Completar segmentación de palabra/unidades lingüísticas para escrituras sin espacios y casos de escritura complejos.
- [ ] Sustituir progresivamente `Intl.Segmenter` en los módulos antiguos; el nuevo segmentador no lo utiliza.

**Límite:** las tablas no cubren todo Unicode ni se declara conformidad UAX #29 completa. Los fixtures son sintéticos; G-DATA-30 sigue 0/30 y G-EXTRACT-30 0/30 integral. Ficha: `docs/GRAPHEME_SEGMENTATION-0.1.0.md`.

### Avance P0 — estructura superficial del documento (DATA-01)

- [~] Implementar `src/source-structure-observations.ts`: líneas y terminadores de línea, párrafos, líneas vacías, espacios y candidatos de oración terminados en signos de puntuación.
- [x] Integrar la señal en `observeNarrativeSourceSurface`, junto a puntos de código y grafemas.
- [x] Añadir diez grupos de pruebas sintéticas para los 30 códigos, saltos CRLF/LF/CR, párrafos, puntuación multiescritura, colas sin signo, presupuestos y entradas adversarias.
- [ ] Evaluar falsos cortes/fusiones por idioma, variante y género en corpus auténticos propios revisados.
- [ ] Ampliar límites de párrafo/bloque desde el documento canónico sin duplicar la lectura/OCR de Área 1.

**Límite:** un límite por puntuación es solo candidato, no oración sintáctica confirmada. No se reconocen abreviaturas, cláusulas, diálogo ni significado. Las muestras son sintéticas; G-DATA-30 sigue 0/30 y G-EXTRACT-30 0/30 integral. Ficha: `docs/SOURCE_STRUCTURE_OBSERVATIONS-0.1.0.md`.

### Avance P0 — unidades ortográficas y candidatos léxicos (DATA-03)

- [~] Implementar `src/source-text-units.ts`: unidades ortográficas delimitadas por espacios/puntuación, sin normalizar el texto y con offsets UTF-16.
- [~] Separar los casos que no deben confundirse con palabras: sílabas ortográficas vietnamitas (`vi`), unidades espaciales coreanas (`ko`) y candidatos de léxico interno provisional en chino/japonés/tailandés (`zh/ja/th`).
- [x] Preservar secuencias CJK/Thai sin coincidencia como `unresolved-script-run`; no fragmentarlas arbitrariamente.
- [x] Integrar `textUnits` en el observador principal y añadir pruebas con muestras de los 30 códigos.
- [ ] Ampliar el léxico propio por variante con autoría, procedencia y revisión lingüística; medir precisión/recobrado y tasa de tramos no resueltos.
- [ ] Incorporar corpus auténticos propios con partición y gold revisado para medir límites/unidades por idioma/variante.
- [ ] Añadir conectores, clíticos, expresiones multipalabra, compuestos y puntuación interna por idioma después de contar con evidencias suficientes.

**Límite:** las salidas son candidatos ortográficos/silábicos o coincidencias provisionales, no segmentación lingüística validada. El bootstrap CJK/Thai no cubre un vocabulario real completo; no abre G-EXTRACT-30. Ficha: `docs/SOURCE_TEXT_UNITS-0.1.0.md`.

### Avance P0 — observación propia de límites de cita (DATA-08)

- [~] Implementar `src/source-quote-observations.ts` 0.1.0 con delimitadores tipográficos visibles, spans literales, offsets UTF-16, anidamiento y estados de apertura/cierre incompletos.
- [x] Exportar la API y añadir diez grupos de pruebas sintéticas; una muestra por cada uno de los 30 códigos declarados.
- [ ] Crear corpus originales propios y gold revisado por idioma/variante; anotar citas editoriales, diálogo, pensamiento, títulos, apóstrofos, anidamiento y límites incompletos.
- [ ] Medir precisión/recall/F1, exactitud de límites, falsos positivos/negativos y abstención por idioma/variante.
- [ ] Ampliar convenciones tipográficas documentadas sin inferir identidad, hablantes ni significado del discurso.

**Límite:** este productor encuentra delimitadores candidatos, no determina que el texto sea diálogo o pensamiento ni atribuye hablantes. Los tests son sintéticos; DATA-08 no está validado 30/30. El resultado forma parte de `quoteBoundaries` en el observador integrado 0.3.0. Fichas: `docs/SOURCE_QUOTE_BOUNDARIES-0.1.0.md` y `docs/SOURCE_SURFACE_OBSERVATIONS-0.3.0.md`.

### DATA-INT-30 / DATA-52 — entrada fuente de 30 idiomas al DAG (2026-12-02)

- [x] Verificar el límite del contrato legacy `EngineLanguage = es | pt | en | und`; no ampliarlo unilateralmente ni editar copias compartidas de las otras áreas.
- [x] Mantener el contrato legacy intacto y crear dentro de Área 2 el contrato específico `narrative.source-document-snapshot-set.v1.0.0`, que declara idioma base y tag BCP 47.
- [x] Registrar `source-surface-acquisition` y su descriptor con soporte explícito de los 30 códigos base.
- [x] Conectar el handler, los presupuestos, artefacto de salida, dispatch nativo y adaptador público.
- [x] Validar el recorrido DAG para los 30 perfiles base, variantes regionales limitadas, escritura/dirección, estrategia de unidades, spans UTF-16, parcialidad, tags incompatibles, revisiones y duplicados.
- [ ] Ampliar perfiles y reglas propias para las variantes regionales pendientes; no asumir que los 97 tags tienen reglas específicas por estar catalogados.
- [ ] Ejecutar el recorrido sobre documentos originales del proyecto diferenciados por idioma/variante/familia, y después medir extracción con corpus/gold revisado.

**CI de DATA-52:** [Área 2–3 run 46819483897](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46819483897) success: Área 2 1.019/1.019, auditoría QA 30/97 success, Área 3 1.559/1.559 e integración real 2→3 16/16. RUNTIME-30 se registra 30/30 solo para la ruta técnica de adquisición de superficie en los 30 códigos base. G-DATA-30 y G-EXTRACT-30 integral permanecen 0/30; no hay corpus humano acreditado. La propuesta histórica `docs/PROPUESTA_CONTRATO_ENTRADA_30_IDIOMAS.md` queda como referencia del límite legacy, no como bloqueo para este contrato fuente dedicado.

### Avance P0 — evaluador gold de extracción por idioma/variante (DATA-EVAL-30)

- [x] Implementar `evaluateSourceAcquisitionGold` con comparación exacta de familia/etiqueta/span UTF-16 contra gold adjudicado.
- [x] Validar origen propio/encargado, derechos/procedencia, corpus train/dev/test, fuentes/géneros independientes, dos revisores y adjudicación.
- [x] Exigir cobertura exhaustiva documento test × familia, incluidos vacíos adjudicados.
- [x] Informar TP/FP/FN, precisión/recobrado/F1 por idioma, tag BCP 47 y familia; no calcular promedio global.
- [x] Propagar truncamiento como parcial y evitar que `measured` se confunda con `validated`.
- [ ] Recibir/encargar datos reales autorizados, preparar snapshots test y gold y ejecutar la evaluación.
- [ ] Establecer umbrales por idioma/variante/familia antes de consultar resultados; corregir falsos positivos/negativos con revisión competente.
- [ ] Extender las familias evaluadas a medidas léxicas, morfológicas, sintácticas, menciones, acciones/eventos, tiempo/espacio y discurso conforme existan productores propios.

**Estado:** diez pruebas sintéticas validan el evaluador. No se han incorporado corpus auténticos; los manifiestos de Área 1 permanecen con `resources: []`. G-DATA-30 0/30, G-EXTRACT-30 0/30 integral. Ficha: `docs/SOURCE_ACQUISITION_GOLD_EVALUATION-0.1.0.md`.

## Fases obligatorias

### Fase 1 — obtención/adquisición de datos (P0, ACTIVA)
1. [ ] Auditar todos los extractores, handlers, adaptadores y capacidades anfitrionas; registrar qué dato obtiene cada uno y el idioma/variante realmente soportado.
2. [ ] Construir matriz de brechas idioma × variante × familia de datos × formato × módulo × recurso × corpus × métrica.
3. [ ] Identificar recursos lingüísticos reales por idioma, coordinar su disponibilidad/licencia con Área 1 y registrar IDs/versiones/checksums/procedencia.
4. [ ] Obtener del texto fuente estructura, segmentos, unidades textuales, información léxica/morfológica, estructuras candidatas, menciones, spans de diálogo/cita, señales de acción/evento, tiempo/espacio y marcadores discursivos.
5. [ ] Preservar texto original, offsets UTF-16 absolutos, documento/revisión, idioma/variante, procedencia, confianza calibrada cuando exista y omisiones.
6. [ ] Implementar corpus gold y fixtures por idioma/variante; medir cada familia de señales con métricas y umbrales acordados antes de la validación.
7. [ ] Superar G-DATA-30 (paquetes de recursos del Área 1) y G-EXTRACT-30 (extracción real por Área 2) con evidencia 30/30.

### Registro histórico sustituido — interpretación no debe esperar a 30/30 (NO OPERATIVO)
8. [ ] Solo tras abrir ambas puertas, resolver identidad/coreferencia, interpretación gramatical/sintáctica, hablantes/roles, acciones/eventos, relaciones, estados, tiempo, conocimiento, causalidad, contradicciones y grafo.
9. [ ] Validar cada operación de interpretación separadamente en los 30 idiomas con corpus anotados y revisión competente; no transferir reglas entre idiomas.

### Fase 3 — consolidación e integración posterior
10. [ ] Consolidar resultados interpretados en grafo/versiones/consultas y completar integración/persistencia/orquestación sin ocultar fallos parciales.

1. [ ] Auditar los extractores, conocimiento y grafos existentes; identificar capacidades, límites y duplicaciones. **Parcial:** `docs/REGISTRO_EXTRACTORES_Y_DEPENDENCIAS-0.12.2.md` registra 11 módulos y `src/execution-planner.ts` describe un DAG por artefactos; faltan consumidores runtime, costes medidos, auditoría del grafo completo y ejecución de suites.
2. [ ] Definir entidades, menciones, afirmaciones, participantes, eventos y relaciones como candidatos con evidencia. **Parcial:** contrato común, validación de evidencia, extractores de menciones/referencias, registro versionado de módulos y salidas de candidatos implementados; faltan extracción abierta y demás tipos narrativos, orquestación y validación runtime.
3. [ ] Fortalecer desambiguación de identidad y correferencia multilingüe.
4. [ ] Mejorar comprensión de oraciones complejas: cláusulas, sujetos compartidos, elipsis, cambios de sujeto y referencias ambiguas. **Parcial:** relativas heurísticas, sujeto compartido en coordinación directa, gapping preposicional y candidatos de primera persona gramatical no expresada ES/PT en inicio, coordinación y subordinación; comparación morfológica principal-subordinada sin resolver correferencia; siguen pendientes validación sintáctica, otros tipos de elipsis, segunda/tercera persona, cambios de sujeto y coordinación compleja.
5. [ ] Construir extracción de acciones/eventos y su estructura temporal y causal explícita.
6. [ ] Completar perfiles de personajes: estados, conocimiento, objetivos, relaciones y trayectorias.
7. [ ] Unificar objetos, lugares, ideas, diálogo, secretos, promesas y recepción de información en un grafo coherente.
8. [ ] Crear detección de contradicciones entre afirmaciones con revisión humana y trazabilidad.
9. [ ] Implementar consultas y vistas de conocimiento reproducibles, aisladas por proyecto.
10. [ ] Entregar adaptador público y fixtures de contrato para Carpeta 3. **Parcial:** adaptadores canónicos documental, libro y bundle EPUB 1.0.0 creados; faltan ejecución de la suite completa y pruebas cruzadas en runtime con Carpeta 1/3.

## Criterio para dar una fase por terminada
- Código funcional dentro de esta carpeta.
- Tipos y API pública documentados.
- Pruebas automatizadas positivas, negativas y de límites.
- Typecheck/build/tests ejecutados y resultado registrado.
- Evidencia, offsets, procedencia y límites verificados.
- Estado y bitácora actualizados.
- Sin dependencias privadas de las otras carpetas.

## Próxima tarea obligatoria — prioridad P0

La siguiente tanda no debe ampliar el grafo semántico. Debe auditar la adquisición real de datos: mapear por cada uno de los 30 idiomas qué señales se obtienen, qué recursos se usan, qué corpus y pruebas lo respaldan, qué módulos participan y qué queda sin cubrir. Después cerrar brechas con extracción funcional y métricas. La interpretación sigue bloqueada hasta G-DATA-30 y G-EXTRACT-30.

## Historial técnico previo — no desplaza la prioridad P0


La versión 0.12.10 alineó la invocación host con la firma auditada del productor: snapshot íntegro, `baseOffset` cero/ausente, arrays densos y límites 5.000/5.000/10.000, `maxAssignments` 1–5.000 y callback síncrono. Su CI aprobó typecheck/build, Área 2 446/446, Área 3 716/716, E2E 2→3 8/8 y E2E global 1→2→3 14/14.

En 0.12.11 se incorporó contabilidad de recursos por etapa en el runner 0.2.0; la CI global 1→2→3 aprobó typecheck/build, Área 1 429/429, Área 2 447/447, Área 3 778/778 e integración 14/14 ([46354297095](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354297095)).

En 0.12.12 se alinea el adaptador con el soporte real de `baseOffset` del productor: acepta texto completo o tramo literal con offset UTF-16 absoluto, verifica el slice exacto y rechaza límites que dividen pares sustitutos. La evidencia producida continúa absoluta y se revalida contra el snapshot íntegro. La ficha está en `docs/PROCESAMIENTO_POR_SPANS_PRODUCTOR_PARTICIPANTES-0.12.12.md`. CI específica 2→3 aprobada: typecheck/build, Área 2 449/449, Área 3 809/809 e integración 9/9 ([#46355939566](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355939566)). La CI global aprobó typecheck/build, Área 1 450/450, Área 2 449/449, Área 3 809/809 e integración cruzada 15/15 ([#46355939500](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355939500)).

Prioridad histórica de integración 0.12.10–0.12.12: conectar el productor externo de participantes de diálogo, que sigue siendo responsabilidad del host y no se modifica desde Área 2. La tarea activa 0.12.22 para avanzar parcialmente NAR-021 se registra al final de este plan.

Persisten la autenticación de procedencia en el host, los productores reales libro/EPUB de Área 1, medición de otros recursos, persistencia/reanudación, caché e invalidación. Mantener gapping y sujeto implícito congelados hasta disponer de corpus anotado y métricas de precisión/recobrado.

## Programa multilingüe P0 — 30 idiomas: adquirir primero, interpretar después

Documento rector obligatorio: [`docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md`](docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md). La lista canónica, las señales DATA-01…DATA-12, la definición de las puertas y sus criterios de aceptación están en ese documento y en [`docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md`](docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md).

**Orden vinculante: G-DATA-30 → G-EXTRACT-30 → interpretación.** No invertir, mezclar ni saltar fases. La interpretación multilingüe no se prioriza hasta que ambas puertas estén superadas individualmente en los 30 idiomas.

### Fase 1A — G-DATA-30: paquetes lingüísticos reales (responsable principal: Carpeta 1)

- [ ] Seguir la auditoría de fuentes, licencias y derechos por recurso y variante.
- [ ] Obtener y verificar recursos lingüísticos reales, corpus y gold legalmente utilizables; conservar versión, origen, licencia, checksum y cobertura.
- [ ] Confirmar normalización no destructiva, variantes y uso local/offline según la directriz maestra de Carpeta 1.
- [ ] Consumir desde Área 2 únicamente paquetes identificados y autorizados; no considerar perfiles `metadata-only`, catálogos candidatos ni fixtures sintéticos como paquetes adquiridos.

**Estado de partida documentado:** G-DATA-30 = 0/30 paquetes completos acreditados. La propiedad de los paquetes y su adquisición pertenece a Área 1; Área 2 no modifica archivos fuera de `2/`.

### Fase 1B — G-EXTRACT-30: obtención de datos narrativos desde los textos fuente (responsable: Carpeta 2)

- [ ] Auditar cada extractor, handler, adaptador y productor: señales obtenidas, idiomas/variantes, formatos, recursos, consumidores, pruebas y brechas reales.
- [ ] Construir la matriz de brechas idioma × variante × familia DATA × formato × módulo × recurso × corpus × métrica.
- [ ] Obtener sobre textos reales la cobertura/estructura, unidades y segmentación, información léxica y morfológica, estructuras candidatas, menciones, diálogo/citas, señales de acciones/eventos, tiempo/espacio/discurso y evidencia/procedencia.
- [ ] Guardar las señales como datos observados o candidatos con spans UTF-16, revisión, variante, recurso/extractor/versiones, cobertura y omisiones. No resolver todavía identidad, correferencia, roles semánticos, causalidad ni canon.
- [ ] Incorporar corpus de evaluación y gold revisado por idioma y familia; fijar umbrales antes de medir precisión, recall, cobertura, falsos positivos/negativos y abstención.
- [ ] Ejecutar pruebas positivas, negativas, ambiguas, Unicode, límites, regresión, texto mixto y documentos extensos; incluir CJK, tailandés, RTL y escrituras índicas cuando corresponda.
- [ ] Cerrar G-EXTRACT-30 solo con evidencia reproducible de 30/30, pruebas/CI sobre el mismo snapshot e informe de omisiones y límites.

**Estado de partida documentado:** G-EXTRACT-30 = 0/30 idiomas con adquisición integral validada. Inglés, español y portugués tienen prototipos/patrones parciales, pero siguen sin validación integral; no cuentan como idiomas aprobados.

### Fase 2 — interpretación correcta (BLOQUEADA)

Solo después de G-DATA-30 = 30/30 **y** G-EXTRACT-30 = 30/30 se retomarán las tareas de resolución de entidades e identidades, correferencia, hablantes y roles, interpretación sintáctica/semántica, eventos y relaciones, estados, conocimiento, tiempo, causalidad explícita, contradicciones y grafo narrativo. Cada capacidad se valida por idioma y variante; no se extrapolan resultados.

**Regla de aceptación:** 29/30 no es suficiente. Una aprobación parcial permite continuar la adquisición de los idiomas pendientes, pero no habilita la Fase 2. No declarar terminado por código existente, locales aceptados, tests sintéticos, compilación ni promedios globales.

## Reorganización integral obligatoria
La arquitectura, reparto, secuencia, orquestación, 30 idiomas/870 pares y puertas G0–G6 están definidos en `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md`. Prioriza tareas del área; cada extractor debe tener consumidor, evidencia, estado, presupuesto y pruebas de integración. Lo pendiente no pasa a completado por esta reorganización documental.


## Inventario maestro y siguiente tarea
El alcance completo compartido y los IDs de capacidades están en `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`. El desglose técnico de esta área está en `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`; la cobertura multilingüe está en `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`. Estos documentos prevalecen como backlog detallado; este plan conserva prioridades operativas. En cada sesión actualizar estado/bitácora y seleccionar el pendiente de mayor prioridad con dependencias satisfechas.


## Hito anterior — primera proyección de asignaciones 0.12.8

Este hito quedó superado por el adaptador 0.2.1 / paquete 0.12.10 y su validación CI 1→2→3. Se conserva esta referencia como historial, no como tarea vigente.

En 0.12.13 se incorpora un adaptador host para `auditNarrativeExtractionByDomain`. Valida snapshots, evidencia y tramos UTF-16, nueve dominios, aritmética de cobertura y truncamiento, y produce `narrative.domain-extraction-audit`. No replica el algoritmo anfitrión ni interpreta gaps como ausencia semántica. Las pruebas usan fixtures; la integración real con el símbolo anfitrión y el pipeline Área 3 siguen pendientes. La próxima prioridad de integración continúa siendo invocar el productor real en el pipeline propietario con el mismo snapshot/revisión.


Hito 0.12.13 fusionado en main mediante PR #68 (`48a00d6bae0ccb86370a2cac14eeb14fd78c05da`). Queda implementado el puente de auditoría de cobertura por dominio y validados sus límites en Área 2→3. Próxima prioridad: conectar en el host el callback real `auditNarrativeExtractionByDomain`, autenticar su procedencia y abastecer evidencias de los nueve dominios; luego ejecutar E2E productor→artefacto de auditoría→consumidor. La CI global conserva un fallo separado en Área 1, documentado en el estado y bitácora, sin alterar el scope de esta área.


## Avance 0.12.14 — auditoría ejecutable desde el DAG

La auditoría de cobertura 0.2.0 queda registrada como módulo `domain-extraction-audit`, con dos artefactos de entrada versionados, dependencia externa de la función host, budgets de stage y salida `narrative.domain-extraction-audit`. Se añade `createNarrativeDomainExtractionAuditHandler` para integrar la invocación del callback en el runner. El caller debe inyectar la función real. No se añade al conjunto de handlers nativos autónomos.

La siguiente tarea no bloqueada consiste en extender el informe de ejecución para que la etapa/artefacto de auditoría sea observable como resultado consumible y probar su serialización de ida y vuelta con un caller externo. La integración real del símbolo anfitrión, evidencia de los nueve dominios y atestación siguen pendientes de la propiedad del host.


La primera CI de 0.12.14 detectó cuatro expectativas de tests no alineadas con el nuevo contrato de entrada, la sanitización de mapas de revisión y el rechazo del runner para dependencias externas no reconfirmadas. Se corrigieron las pruebas y el texto del warning; queda pendiente repetir CI sobre el nuevo SHA.


Hito 0.12.14 integrado en `main` mediante [PR #69](https://github.com/jmpixelapp-jpg/desarrollo/pull/69), commit `77cfa34205aa240ab5eda620e5fc97671d4a04b0`. CI específica 2→3 [#46360441498](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46360441498) y CI global [#46360441491](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46360441491) aprobaron typecheck/build, Área 2 473/473, Área 3 841/841, integración 2→3 12/12, Área 1 466/466 e integración global 18/18.

Siguiente tarea: entregar un constructor/contrato verificable para `narrative.domain-extraction-audit-evidence` desde productores reales, y ejecutar el callback real `auditNarrativeExtractionByDomain` dentro del host con procedencia autenticada. El handler DAG ya admite la inyección, pero no suplanta al productor ni al host.


### Productor de recurrencia textual integrado

- [x] Implementar detección de oraciones repetidas literalmente, sin inferir equivalencias semánticas.
- [x] Emitir referencias con evidencia ligada a proyecto, documento y revisión exacta.
- [x] Registrar handler incorporado, artefacto de salida, scope y presupuesto (2.000 por defecto; máximo 10.000).
- [x] Exponer la capacidad `assertion-recurrence.verbatim-sentence` y operación `verbatim-assertion-recurrence`.
- [x] Probar el productor y el handler real; Carpeta 2 477/477 y contrato 2→3 E2E 12/12 aprobados.
- [ ] Finalizar y comprobar la matriz completa 1→2→3 del último commit.


### Resultado de CI del snapshot documentado — 2026-11-30

El commit final de documentación `c1f846b35a76e33db7313e948681fababfe14360` quedó validado en las matrices pertinentes:
- Área 3: 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 12/12 aprobadas.
- Matriz global 1→2→3: compilación/typecheck de las tres áreas aprobado; Carpeta 2 477/477; Carpeta 3 868/868; E2E 18/18. La matriz global conserva un fallo ajeno a estos cambios en Carpeta 1: `1/tests/language-corpus-manifest.test.mjs:109`, prueba «acepta etiquetas unknown y mixed con revisión gold doble»; esperaba `valid` y recibió `rejected` (505/506 en Carpeta 1). No se modificó Carpeta 1.


### Verificación E2E de recurrencia — 2026-11-30

- [x] Añadir prueba que invoque el productor real `discoverVerbatimAssertionRecurrence` de Carpeta 2.
- [x] Simular el límite de intercambio serializando el DTO con JSON.
- [x] Entregarlo al executor real de Carpeta 3 a través de `narrativeProvider`.
- [x] Comprobar agrupación, ocurrencias y evidencias ancladas al snapshot.
- [ ] Confirmar CI de este nuevo commit.


### CI confirmado para la prueba E2E de recurrencia — 2026-11-30

Validación del commit de código `fbb424ebec7efddf26214a85213fa63405ba9cde` (HEAD de código antes de estos apuntes documentales):
- Área 3: typecheck/build y 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 13/13 aprobadas.
- Matriz 1→2→3: typecheck/build aprobado; Carpeta 1 506/506, Carpeta 2 477/477, Carpeta 3 868/868 y E2E 19/19 aprobadas.

La prueba añadida verifica el productor real de Carpeta 2, el JSON roundtrip y la ejecución del handler de Carpeta 3 con evidencia ligada al snapshot. No quedan fallos en estas ejecuciones para el commit indicado.


### Puente narrativo directo hacia Carpeta 3

- [x] Crear un proveedor compatible con `LiteraryOperationExecutor.narrativeProvider`.
- [x] Limitarlo a la operación explícita `narrative-assertion-recurrence`.
- [x] Validar identidad de proyecto, documento y snapshot antes de producir el sobre.
- [x] Propagar `budgets.maxItems`, advertencias, omisiones y estado parcial.
- [x] Añadir pruebas de envelope, operación no aplicable, presupuesto parcial y rechazos de identidad.
- [ ] Confirmar CI del proveedor y de la E2E actualizada.


### CI del proveedor directo y la E2E — 2026-11-30

Para el código del proveedor `provideNarrativeAssertionRecurrence` y la prueba E2E actualizada, las ejecuciones específicas finalizaron correctamente: Área 3 868/868; integración 2→3: Carpeta 2 482/482, Carpeta 3 868/868 y E2E 13/13. La matriz global compiló las tres áreas y pasó Carpeta 2 482/482, Carpeta 3 868/868 y E2E 19/19, pero reportó 2 fallos ajenos a estos cambios en Carpeta 1 (510/512): `1/tests/language-corpus-evaluation.test.mjs:86` esperaba `canonical-text-digest-mismatch` y recibió `canonical-text-length-mismatch`; `1/tests/language-corpus-manifest.test.mjs:92` esperaba versión `1.0.0` y recibió `1.1.0`. No se modificó Carpeta 1.


### Puente narrativo unificado

- [x] Unificar despacho por operación para `narrative-entity-recurrence` y `narrative-assertion-recurrence`.
- [x] Obtener identidades exclusivamente de `options.entityCatalog` explícito; no inferir un catálogo desde el manuscrito.
- [x] Validar proyecto, identidad única, alias y presupuesto de menciones.
- [x] Mantener DTO independientes `entityMentionDiscovery` y `assertionDiscovery` dentro del envelope versionado común.
- [x] Conservar wrapper `provideNarrativeAssertionRecurrence` para compatibilidad.
- [x] Agregar pruebas del proveedor y E2E para ambas operaciones mediante el executor de Carpeta 3.
- [ ] Confirmar CI del último commit.


### CI final confirmado para el proveedor narrativo unificado — 2026-11-30

Commit validado `dfaa5a6cc70a4edb0a32c55f102729f371bc90f9`:
- Compilación y typecheck de las áreas 1, 2 y 3: aprobados.
- Carpeta 1: 513/513 pruebas aprobadas.
- Carpeta 2: 485/485 pruebas aprobadas.
- Carpeta 3: 868/868 pruebas aprobadas.
- Integración real global 1→2→3: 20/20 pruebas aprobadas.
- Workflow específico Carpeta 2→3: 485/485, 868/868 y 14/14 E2E aprobadas.
- Workflow Área 3: 868/868 pruebas aprobadas.

No quedan fallos en estas ejecuciones para el commit indicado. El proveedor común `provideNarrativeKnowledge` tiene pruebas para ambas operaciones, y las dos rutas están verificadas a través del executor de Carpeta 3. La función `provideNarrativeAssertionRecurrence` conserva compatibilidad y también valida la solicitud antes de decidir si aplica.

 
## Avance 0.12.15 — validación estricta de solicitudes JSON

- Se endurece el preflight común de `OperationRequest`: la solicitud completa se valida como árbol de datos JSON antes de leer campos operativos.
- Se rechazan arrays dispersos, propiedades añadidas a arrays, claves Symbol, propiedades no enumerables, getters/setters, prototipos no JSON, ciclos, valores no finitos y funciones.
- Se permiten objetos planos con prototipo `Object.prototype` o `null`, arrays ordinarias densas y referencias compartidas no cíclicas.
- Se establecen topes agregados: profundidad 16, arrays de 10.000 elementos, 100.000 nodos y 2.000.000 unidades UTF-16 de cadenas/clave.
- Se añaden pruebas adversariales específicas en `tests/evidence.test.mjs`; no se marca como validado hasta ejecutar typecheck/build/suite sobre el mismo commit.
- No cambia el contrato común 1.0.0, no se ejecutan extractores y no se modifica ninguna ruta fuera de `2/`.

**Siguiente prioridad:** tras validar 0.12.15, completar el mapa de consumidores runtime del registro narrativo y medir costes reales por módulo; mantener los módulos heurísticos lingüísticos congelados hasta contar con corpus anotado y métricas.


### CI confirmada — validación JSON 0.12.15 (2026-11-30)

Commit de código probado: `6e57a84a594841ca55df55c221bcbce97b7c5fd7`.

- Workflow Área 2→3 [#46464600396](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46464600396): typecheck/build aprobados; Área 2 **495/495**, Área 3 **879/879**, E2E **14/14**.
- Workflow global 1→2→3 [#46464600355](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46464600355): typecheck/build de las tres áreas aprobados; Área 1 **533/533**, Área 2 **495/495**, Área 3 **879/879**, E2E global **20/20**.

Ambos workflows finalizaron en success. La nueva prueba cubre los límites agregados de nodos y cadenas. La validación JSON estricta queda validada por CI para el SHA indicado; el contrato de integración continúa en 1.0.0.

## Avance 0.12.16 — contrato validado de eventos de objetos — 2026-11-30

- [x] Definir DTO versionado de eventos de objetos con identidad estable, línea temporal, orden, estado y evidencia literal.
- [x] Exigir poseedor origen/destino en transferencias y ubicación origen/destino en movimientos; no inferir extremos ausentes.
- [x] Validar snapshot/revisión/evidencia exacta, offsets UTF-16, IDs duplicados, enumeraciones, orden y límite de 10.000 eventos.
- [x] Mantener eventos ambiguos separados de eventos soportados y devolver un lote inmutable.
- [x] Añadir pruebas positivas, negativas, de evidencia alterada/obsoleta y límites.
- [ ] Crear el productor semántico que extraiga eventos desde acciones narrativas reales y los enlace con entidades ya resueltas.
- [ ] Conectar el lote validado al proveedor de conocimiento narrativo y demostrar E2E real 2→3.

El módulo `src/narrative-object-events.ts` valida un contrato de entrada; no se presenta como extractor semántico ni como capability end-to-end. Especificación: `docs/CONTRATO_EVENTOS_OBJETOS-0.1.0.md`.
### CI del contrato de eventos de objetos — 2026-11-30

El commit de código `59e1018bf995722c729c50280c223db25affaf54` quedó validado en el workflow 2→3 [#46479849790](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46479849790): Carpeta 2 **502/502**, Carpeta 3 **941/941** y E2E existente **14/14**. El contrato y sus pruebas locales quedan validados. Esta ejecución no acredita todavía extracción semántica de eventos de objetos ni E2E de objetos, porque el productor de acciones narrativas sigue pendiente.
## Avance — detección candidata de acciones sobre objetos — 2026-11-30

- [x] Crear `narrative-object-event-mentions.ts` para buscar coocurrencias literales de objetos ya catalogados y frases de acción configuradas.
- [x] Mantener las salidas en `review-required` o `ambiguous`; nunca generar eventos `supported` solo por coocurrencia.
- [x] Conservar evidencia literal con offsets UTF-16 y marcar `textOrder` como posición textual, no cronología.
- [x] Exponer el descubrimiento mediante la operación `narrative-object-event-mentions` del proveedor narrativo, con catálogos explícitos en options.
- [x] Añadir pruebas del descubrimiento y de la operación del proveedor.
- [ ] Validar CI final después de las correcciones de escapes Unicode.
- [ ] Incorporar análisis sintáctico/semántico que confirme el vínculo acción-objeto y revisión humana para cronología y roles.
- [ ] Conectar solo eventos confirmados por ese proceso al DTO de eventos y al consumidor de Carpeta 3.

Esta etapa no es un extractor semántico completo. No resuelve agente, negación, modalidad, citas, recuerdos, correferencia, transferencia ni cronología narrativa. La documentación de límites y uso está en `docs/EXTRACCION_CANDIDATA_EVENTOS_OBJETOS.md`.
### Resultado de validación del descubrimiento candidato — 2026-11-30

- [x] Corregir el corte de oraciones: el patrón anterior escapaba incorrectamente `\\n` y dividía frases al encontrar la letra «n»; ahora conserva cada oración completa.
- [x] Centralizar coincidencias literales con límites de palabra Unicode y preferencia por formas nominales más largas cuando se solapan.
- [x] CI Área 2→3 aprobada en el SHA `8d2b75387742f81dd8e1a088636f140d271c81e6`: build, suite de Carpeta 2, suite de Carpeta 3 e integración real 2→3 aprobados ([run #46482599799](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46482599799)).
- [x] CI global 1→2→3 aprobada en el mismo SHA ([run #46482599996](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46482599996)).

El productor sigue siendo léxico y conservador: las salidas son `review-required` o `ambiguous`, no eventos confirmados. No atribuye sintaxis, cronología narrativa ni roles de transferencia.
### Confirmación explícita de candidatos de eventos — 2026-11-30

- [x] Añadir `reviewNarrativeObjectEventMentions` para promover candidatos únicamente mediante decisiones explícitas `confirmed`/`rejected`.
- [x] Exigir `timelineId` y `chronologyOrder` al confirmar; exigir poseedor origen/destino para transferencias y ubicación origen/destino para movimientos mediante el validador del contrato.
- [x] Conservar candidatos rechazados y pendientes fuera del lote de hechos soportados.
- [ ] Completar CI del nuevo paso de revisión y su prueba de contrato.

Esta función no ejecuta una revisión semántica automática: recibe decisiones externas y las valida antes de construir el lote consumible por Carpeta 3.
### Validación de la puerta de revisión explícita — 2026-11-30

- [x] Build y pruebas de Carpeta 2/Carpeta 3 más integración real 2→3 aprobados para `55155c7e275228ce9b6a08f2482e805f315b40a6` ([run #46482992437](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46482992437)).
- [x] Verificación global 1→2→3 aprobada para el mismo SHA ([run #46482992420](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46482992420)).

La puerta de revisión ya tiene pruebas para promoción confirmada, cronología obligatoria, extremos de transferencia y movimiento, rechazo y pendientes. El productor semántico automático sigue siendo una etapa posterior.
### Salvaguardas de revisión de eventos de objetos — 2026-11-30

- [x] Revalidar evidencia literal de todos los candidatos contra el snapshot de proyecto/documento/revisión antes de procesar decisiones.
- [x] Rechazar candidatos duplicados o con estructura/estado/tipo de evento inválidos.
- [x] Bloquear la promoción de candidatos `ambiguous` a `supported`; requieren desambiguación previa, no basta con confirmar el primer evento detectado.
- [x] Añadir pruebas negativas para ambigüedad y evidencia manipulada.
- [ ] Confirmar CI final del commit `58d6ceb81ff8d909b6ff113c9bd80c804d9ed904`.

Esta puerta sigue siendo revisión explícita, no un analizador semántico automático.
### Propagación de truncamiento en revisión — 2026-11-30

- [x] Preservar `complete`/`partial` del descubrimiento en el resultado de revisión.
- [x] Propagar warnings y omissions para evitar que un subconjunto truncado parezca un resultado exhaustivo.
- [x] Validar que el envelope de descubrimiento incluya metadatos de advertencias/omisiones con forma de array.
- [x] Añadir prueba de revisión de descubrimiento truncado.
- [ ] Confirmar CI del commit `d17bc9198679decd36ad3f06966d991b7f2bffa4` y sus actualizaciones documentales.
### E2E de eventos de objetos 2→3 — 2026-11-30

- [x] Ejecutar proveedor real de Carpeta 2 para descubrir acciones sobre objetos.
- [x] Aplicar la puerta de revisión explícita con cronología narrativa.
- [x] Serializar/rehidratar el lote validado y entregarlo al adaptador real de Carpeta 3.
- [x] Verificar auditoría `lost → used`, hallazgo editorial candidato/no revisado, dos evidencias exactas y manuscrito inalterado.
- [x] CI específica 2→3 aprobada para el commit `1686c8dfed8df549cd5c47c02497968859461586` ([run #46484416679](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46484416679)).
- [ ] Completar CI global 1→2→3 de este commit.

El E2E cubre productor léxico + decisión explícita + consumidor. No acredita análisis sintáctico ni confirmación semántica automática.
### Alertas contextuales conservadoras para acciones de objetos — 2026-11-30

- [x] Añadir marcadores configurables `negation`, `modality`, `conditional` y `reported` al descubridor de menciones de eventos.
- [x] Exponerlos por el proveedor común mediante `options.objectEventContextMarkers` con validación de forma, límites y duplicados.
- [x] Marcar como `ambiguous` los candidatos con marcadores locales previos a la acción; bloquear su promoción automática a `supported` por la puerta de revisión actual.
- [x] Preservar `contextFlags` y validar su estructura al revisar el envelope.
- [x] Añadir pruebas directas y del proveedor para negación, modalidad, marcadores posteriores, datos malformados y duplicados.
- [ ] Confirmar CI Área 2, integración 2→3 y matriz global 1→2→3.

Alcance deliberadamente limitado: los marcadores deben configurarse por idioma/corpus y solo generan alertas locales. No son un parser sintáctico ni resuelven el alcance de negación o modalidad en subordinadas, discurso indirecto o citas.
### CI aprobada — marcadores contextuales de acciones de objetos — 2026-11-30

Commit validado `fe650d330500bbe4fde621f2481a9c748d1a128d`:
- Área 2→3: Carpeta 2 518/518, Carpeta 3 941/941 e integración 15/15; build/typecheck aprobados ([run #46485738442](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46485738442)).
- Matriz global 1→2→3: Carpeta 1 571/571, Carpeta 2 518/518, Carpeta 3 941/941 e integración global 21/21; build/typecheck aprobados ([run #46485738542](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46485738542)).

Se corrigió durante la validación un error de tipado de `contextFlags` y una expectativa de test que no coincidía con el mensaje real de rechazo. El SHA final indicado pasó ambas matrices.
### Conservación de acciones múltiples en el descubrimiento de objetos — 2026-11-30

- [x] Generar una propuesta separada por cada acción léxica detectada junto a cada objeto mencionado en la oración.
- [x] Incluir offsets de la acción en el identificador estable para distinguir propuestas paralelas.
- [x] Marcar todas las propuestas de oraciones con varias acciones u objetos distintos como `ambiguous`.
- [x] Mantener evidencia local por pareja objeto–acción y evitar la promoción automática de combinaciones no resueltas.
- [x] Añadir prueba que verifica que `lost` y `found` se conservan ambos en una oración, sin privilegiar el primer verbo.
- [ ] Validar build, suites de Carpeta 2/3 y matriz global 1→2→3.

Nota: las combinaciones cruzadas de una oración con varios objetos y acciones son candidatas ambiguas, no relaciones sintácticas confirmadas.
### CI aprobada — conservación de acciones múltiples — 2026-11-30

Commit validado `864b84ff0aa1edcb0ab3318426c91dc180b728e2`: Área 2→3 con Carpeta 2 518/518, Carpeta 3 941/941 y E2E 15/15 ([run #46486504202](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46486504202)); matriz global con Carpeta 1 571/571, Carpeta 2 518/518, Carpeta 3 941/941 e integración global 21/21 ([run #46486504160](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46486504160)). Build y typecheck aprobados en ambas.
### Evidencia local de acciones con menciones repetidas — 2026-11-30

- [x] Anclar cada acción a la mención nominal del objeto más cercana para evitar fragmentos de evidencia que incorporen una mención anterior no pertinente.
- [x] Mantener las propuestas ambiguas cuando una oración contiene varias acciones o varias menciones del mismo objeto.
- [x] Añadir aserciones de evidencia exacta para «perdió la llave» y «encontró la llave».
- [ ] Ejecutar y verificar build, suites de Área 2/3 e integración global para los commits de esta corrección.

La cercanía acota la evidencia y no constituye análisis sintáctico ni confirma la relación objeto–acción.

### Modelo candidato agente–acción–objeto — 2026-11-30

- [x] Crear un compositor separado que reutiliza menciones explícitas de personajes, predicados compartidos y menciones léxicas de objetos.
- [x] Exigir coincidencia exacta del predicado y contención de su evidencia dentro del fragmento objeto–acción; no atribuir agente por proximidad.
- [x] Conservar evidencias separadas de agente, acción y objeto, validadas contra el snapshot.
- [x] Propagar ambigüedad, estado parcial, advertencias y omisiones de las fuentes.
- [x] Mantener el resultado como `candidate`/`ambiguous`; no promover eventos ni modificar manuscritos.
- [x] Añadir pruebas de alineación exacta, no atribución entre oraciones, ambigüedad y truncamiento.
- [x] Verificar build/typecheck, suites de Área 2/3 y matrices de integración del modelo.

Documentación: `2/docs/MODELO_RELACIONES_AGENTE_ACCION_OBJETO.md`. El modelo depende de la heurística de sujeto compartido existente (español, portugués e inglés) y no equivale a análisis sintáctico completo ni representa cobertura integral de los 30 idiomas.

### Exposición pública del modelo agente–acción–objeto — 2026-11-30

- [x] Añadir la operación explícita `narrative-action-relations` al proveedor de conocimiento narrativo.
- [x] Exigir catálogos de entidades, objetos y acciones; reutilizar el mismo snapshot y propagar los descubrimientos de origen.
- [x] Añadir pruebas del recorrido público y de ausencia de atribución cuando no existe catálogo de personajes.
- [x] Validar CI de la exposición pública (build/typecheck, 524 pruebas de Área 2, 941 de Área 3 y 15 E2E 2→3).
- [ ] Confirmar la ejecución documental final del plan actualizado.

La respuesta expone descubrimientos fuente y relaciones candidatas; no crea eventos soportados ni cambia el contrato de Carpeta 3. CI de código y pruebas aprobada en [Área 2→3 #46488381755](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46488381755) y [contratos globales #46488381896](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46488381896), commit `1f5e52796ea7acd4464810ef651857b1ee6c9bbb`.

### Transparencia ante truncamiento del modelo relacional — 2026-11-30

- [x] Detectar relaciones adicionales cuando se alcanza `maxCandidates`.
- [x] Marcar el descubrimiento como `partial` solo si hay resultados adicionales realmente omitidos.
- [x] Propagar advertencia y omisión sin inventar el número de relaciones no procesadas.
- [x] Añadir prueba de truncamiento real y conservar la prueba de estado completo cuando no hay omisiones.
- [ ] Verificar build, suites y workflows de integración para la corrección.


## Mapa de consumidores runtime y métricas del runner — 0.12.16

- [x] Auditar los módulos registrados y distinguir los 12 handlers incorporados del módulo de auditoría host-injected.
- [x] Mapear wrappers públicos del proveedor frente a productores registrados; separar las operaciones de candidatos fuera del DAG.
- [x] Derivar consumidores de artefactos desde producedArtifacts/requiredArtifacts, separando dependencias de implementación.
- [x] Documentar el adaptador host de diálogo y el artefacto consumido por pronoun-antecedents.
- [x] Añadir agregador de duración, contadores de artefactos, payload UTF-16 y estados a partir de ejecuciones del runner.
- [x] Añadir pruebas de wiring, rutas directas, inmutabilidad y agregación/validación de mediciones.
- [x] Confirmar CI del commit 0.12.16: typecheck/build/suites sobre el mismo SHA (52287d8; Área 2 534/534, Área 3 941/941, E2E 2→3 15/15; global Área 1 583/583, Área 2 534/534, Área 3 941/941, E2E 21/21).
- [ ] Medir costes con libros reales y corpus representativo; las cifras de tests son fixtures, no benchmarks.

El mapa no implica que un módulo se haya ejecutado. Los costes solo se agregan desde etapas presentes en NarrativeExecutionRun; los módulos ausentes no reciben coste cero artificial. Las rutas provider-only, export-only y host-injected se mantienen explícitas.

### Sincronización de expectativas históricas de pruebas — 2026-11-30

- [x] Corregir la versión esperada del adaptador en `domain-extraction-audit-adapter.test.mjs` para alinearla con `2/package.json` (`0.12.16`).
- [x] Actualizar la lista esperada de capacidades del adaptador con las dos capacidades ya implementadas.
- [x] Repetir la suite completa de Área 2 y la matriz global tras estos ajustes; ambas matrices finalizaron en success.

- [x] Corregir también la aserción histórica de versión en `implicit-subject-candidates.test.mjs` (0.12.14 → 0.12.16), detectada en la segunda ejecución completa.
- [x] Repetir y confirmar las suites después de corregir las tres expectativas históricas; el snapshot final quedó validado en CI 2→3 y global.


### Fixture de truncamiento relacional alineado con el algoritmo — 2026-11-30

- [x] Usar una sola oración con sujeto explícito y dos predicados coordinados reconocidos por el perfil español (perdió/tomó).
- [x] Mantener la expectativa de dos relaciones antes de aplicar maxCandidates=1.
- [x] Confirmar en CI que el caso completo produce dos candidatos y el límite produce partial con warning/omission (run 2→3 #46490331518 y global #46490331209).


### Validación final del mapa runtime y su corrección de suite — 2026-11-30

Commit validado: 52287d8f01bd72c546ffc686b85db8071145d1fc. Build/typecheck de las tres áreas y suites de Área 1 (583/583), Área 2 (534/534), Área 3 (941/941) e integración global (21/21) aprobados. La matriz 2→3 aprobó Área 2 534/534, Área 3 941/941 e integración 15/15. Runs: [#46490331518](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490331518) y [#46490331209](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490331209).


## Recorrido provider-only de revisión explícita de eventos de objetos — 0.12.17 (2026-11-30)

- [x] Añadir operación pública narrative-object-event-review sin alterar contrato común 1.0.0.
- [x] Recalcular candidatos desde el mismo snapshot y catálogos explícitos; impedir que el caller inyecte directamente un discovery arbitrario como fuente del lote confirmado.
- [x] Validar lista de decisiones, IDs, campos permitidos, cronología y límites; admitir lista vacía para dejar todo pendiente.
- [x] Bloquear promoción de candidatos ambiguos y exigir evidencia/revisión explícita para generar eventos supported.
- [x] Propagar partial, advertencias y omisiones del descubrimiento cuando maxItems trunca resultados.
- [x] Actualizar el mapa de consumidores y pruebas de la ruta provider-only.
- [x] Confirmar typecheck/build, suites Área 2/3 y E2E 2→3 / matriz global; los runs #46493323249 y #46493323529 finalizaron en success.
- [ ] Definir contratos de artefactos y prerequisitos antes de registrar descubrimiento/revisión en el DAG; no inferir que provider-only equivale a integración del runner.
- [ ] Medir precisión/recobrado y costes con corpus anotados/libros reales; los fixtures no son benchmarks.

La ruta exige que la decisión se origine en un candidateId devuelto por el descubrimiento de la misma combinación de texto, revisión y catálogos. Si cambian texto, revisión, ID/nombre/alias del objeto o léxico, el identificador puede cambiar y la decisión debe volver a solicitarse. La operación no atribuye por sí misma autoría, causalidad ni cronología.

### CI de fixture relacional previo (sin cambios funcionales 0.12.17)

El commit 23a20790501359303ce3b31f08b8ca10bc0f2182 superó la suite Área 2→3 y la matriz global, runs #46490697738 y #46490697755, ambos success. El intento anterior 26302f62f4d3d733bbcc6a0e02b8c2b4c7aa1e71 falló y fue sustituido por el fixture de propuestas múltiples del commit validado. Estos resultados no validan el código 0.12.17 de esta sección.


### Corrección de CI de la operación provider-only 0.12.17

- [x] Typecheck/build aprobados en el primer SHA.
- [x] Integración real 2→3: 15/15 aprobadas; Área 3: 956/956.
- [x] Identificar fallo unitario único: fixture de capacidades estáticas de entity-mentions.test.mjs no incluía la capacidad nueva del adaptador.
- [x] Sincronizar la expectativa literal con el adaptador 0.12.17.
- [x] Repetir suite completa de Área 2 y matriz global en el SHA de corrección: Área 2 539/539, Área 1 586/586, Área 3 956/956, E2E global 21/21; ambos workflows success.


## DAG nativo para descubrimiento de objetos y acciones — 0.12.18 (2026-11-30)

- [x] Registrar `object-event-mentions` con entradas/salidas y presupuestos explícitos.
- [x] Definir artefactos de catálogo de objetos, léxico de acciones y marcadores contextuales con contratos 1.0.0 y scope de proyecto.
- [x] Definir artefacto de descubrimientos 1.0.0 por documento/revisión.
- [x] Incorporar handler de primera parte que reutiliza el extractor existente sin duplicar su algoritmo.
- [x] Aplicar límite acumulado de candidatos y suprimir artefactos de lotes parciales.
- [x] Añadir pruebas de planificación, handler, evidencia, aislamiento de proyecto, versión de contratos y truncamiento.
- [x] Actualizar adaptador, mapa runtime y documentación de arquitectura/contratos.
- [x] Validar build/typecheck, suites completas y matrices 2→3/global: #46497628552 y #46497627867 success; Área 2 546/546, Área 3 980/980, Área 1 global 596/596, E2E 2→3 15/15 y E2E global 21/21.
- [x] Definir el artefacto de decisiones explícitas y registrar `object-event-review` con dependencia obligatoria de descubrimiento de la misma ejecución; metadata del revisor queda caller-attested, sin autenticación.
- [x] Diseñar e integrar `action-relation-candidates` con entradas versionadas y prerequisitos obligatorios `object-event-mentions` + `shared-subject-candidates`; mantener la relación como candidata y exigir coincidencia exacta del predicado.
- [ ] Medir precisión/recobrado y coste con corpus anotados y libros reales; los fixtures no son benchmarks.

La etapa no produce eventos confirmados: sus outputs son exclusivamente candidatos `review-required` o `ambiguous`. Su truncamiento es acumulado por solicitud y no se propaga como lote completo.


El conjunto de handlers se versiona como 0.4.0 por la incorporación del nuevo ID. El registro 0.3.0 mantiene la misma forma de descriptor y el contrato compartido 1.0.0 no cambia.


### Corrección de CI inicial de 0.12.18

- [x] Identificar fallo único en tests/canonical-document-adapter.test.mjs: la expectativa de getInputContracts omitía los tres contratos de artefactos de objetos.
- [x] Añadir narrative-object-catalog.v1.0.0, narrative-object-action-lexicon.v1.0.0 y narrative-object-context-markers.v1.0.0 a la expectativa.
- [x] Repetir suite completa y matrices 2→3/global tras corregir la expectativa: #46497974706 y #46497974725 success; Área 2 546/546, Área 3 989/989, Área 1 611/611, E2E 15/15 y 21/21.



## Revisión explícita de eventos objeto–acción en DAG — 0.12.19 (2026-11-30)

- [x] Añadir contrato 1.0.0 para decisiones humanas por documento/revisión y metadatos reviewId/reviewerId/reviewedAt.
- [x] Registrar `object-event-review` con `object-event-mentions` como executionPrerequisite obligatorio.
- [x] Añadir artefacto de salida versionado `narrative.object-event-reviews`.
- [x] Exigir descubrimiento producido por el módulo de detección en la misma ejecución; rechazar artefactos de discovery aportados por el caller.
- [x] Validar proyecto, documentos/revisiones, claves, timestamps, candidate IDs, decisiones duplicadas, cronología, ambiguity gate y roles de transferencia/movimiento.
- [x] Preservar aprobados, rechazados y pendientes; lista vacía es válida.
- [x] Aplicar límite acumulado de 5.000 decisiones y suprimir el artefacto cuando hay partial/truncamiento.
- [x] Añadir pruebas de handler, planificador, registro y mapa runtime.
- [x] Incrementar paquete/adaptador a 0.12.19 y handler set a 0.5.0; conservar registry 0.3.0 y contrato común 1.0.0.
- [x] Documentar frontera de confianza: el caller declara reviewerId/reviewedAt; autenticación real es responsabilidad del host.
- [x] Ejecutar CI 2→3/global sobre el SHA de corrección 2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4: ambos success; Área 2 555/555, Área 3 1004/1004, Área 1 631/631, E2E 2→3 15/15 y E2E global 21/21; typecheck/build aprobados.
- [ ] Integrar autenticación del revisor en el host (fuera del alcance/propiedad de Área 2).
- [ ] Medir la calidad de revisión con corpus anotado; mantener en pendiente cobertura de 30 idiomas/870 pares.

La salida de revisión no convierte datos de identidad del revisor en credenciales verificadas. El evento pasa a `supported` solo tras la decisión explícita válida; los casos ambiguos, rechazados, pendientes o parciales no se promueven.


### Corrección de aserciones detectada por CI inicial de 0.12.19

- [x] Mantener explícita la diferencia de estado del runner: un fallo de la etapa revisora tras descubrimiento completado produce `run.status="partial"` y `object-event-review.status="failed"`.
- [x] Comparar los valores del artefacto JSON de decisiones por sus campos normalizados, no por el prototipo de objeto que conserva el runner.
- [x] Mantener las verificaciones de fallo de la etapa, la ausencia de artefacto de salida y los errores de candidateId/ambiguous/revisión/timestamp.
- [x] Repetir Área 2, Área 3, E2E 2→3 y matriz global en el SHA 2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4; ambos workflows success.


## Relaciones agente–acción–objeto en DAG — 0.12.20 (2026-11-30)

- [x] Versionar el descubrimiento completo de sujetos compartidos 1.0.0 por documento/revisión, conservando status, warnings, omissions y processedAnchors, además del artefacto histórico de findings.
- [x] Registrar `action-relation-candidates` con prerequisitos obligatorios `object-event-mentions` y `shared-subject-candidates`.
- [x] Añadir salida `narrative.action-relation-candidates`, contrato 1.0.0, con vínculo a los IDs originales de ambos descubrimientos.
- [x] Asegurar correspondencia exacta de predicado; no atribuir agente por mera proximidad entre oraciones.
- [x] Mantener estados candidate/ambiguous; no producir relaciones supported ni eventos confirmados.
- [x] Aplicar presupuestos 1.000/5.000 acumulados y suprimir la salida de lote parcial.
- [x] Añadir pruebas de planificación, ejecución, evidencia UTF-16, no-atribución por proximidad, propagación de ambigüedad y truncamiento intra/multidocumento.
- [x] Subir paquete/adaptador a 0.12.20 y handlers a 0.6.0; mantener registro 0.3.0 y contrato compartido 1.0.0.
- [x] Validar typecheck/build, suites Área 2/3 y matrices 2→3/global sobre 887e37e5df93aafda4d3d55b7f95f5b7a202eb76: Área 2 562/562, Área 3 1016/1016, Área 1 659/659, E2E 15/15 y 21/21; ambos workflows success.
- [ ] Ampliar sintaxis/agentes múltiples con corpus y revisión; no declarar NAR-007/008 completos.
- [ ] Medir precisión/recobrado, calibración, cobertura por idioma y coste sobre corpus anotados/libros reales.

La salida es una propuesta de alineación de evidencias. No confirma agente, paciente ni estructura argumental sintáctica, y no debe usarse como canon sin revisión explícita.


### Corrección de typecheck inicial — relaciones agente–acción–objeto 0.12.20

- [x] Eliminar las inserciones de descubrimiento compartido que habían entrado accidentalmente en entity-mentions y reviewed-descriptive-references.
- [x] Capturar `processedAnchors` y diagnósticos exclusivamente en `createSharedSubjectHandler`.
- [x] Tipar como `unknown` el valor iterado durante la validación de IDs y estrechar el tipo dentro del callback.
- [ ] Repetir typecheck/build, suites completas y matrices 2→3/global sobre el SHA corregido.



**Validación final CI:** commit `887e37e5df93aafda4d3d55b7f95f5b7a202eb76`. Área 2→3 [#46505356011](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505356011), success: typecheck/build, Área 2 562/562, Área 3 1016/1016, E2E 15/15. Matriz global [#46505355867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505355867), success: typecheck/build, Área 1 659/659, Área 2 562/562, Área 3 1016/1016, E2E 21/21. No se ejecutó npm localmente.

## Revisión humana de relaciones agente–acción–objeto en DAG — 0.12.21 (2026-11-30)

**ID estable:** `2-NAR-007-ACTION-RELATION-REVIEW-DAG-01`.

- [x] Añadir contrato de decisiones versionado 1.0.0 con ámbito exacto por documento/revisión y metadatos caller-attested.
- [x] Añadir etapa `action-relation-review` cuyo prerequisito obligatorio es `action-relation-candidates` del mismo DAG.
- [x] Añadir decisiones `accept`/`reject`; mantener como `pending` las propuestas no decididas.
- [x] Rechazar aceptación de propuestas ambiguas o con varios agentes candidatos; validar IDs, spans UTF-16, duplicados y revisión vigente.
- [x] Mantener atomicidad: descubrimiento parcial o presupuesto superado no publica un artefacto de revisión completo.
- [x] Actualizar contrato de integración, registro, scopes de artefactos, adapter público, handler set y mapa runtime.
- [x] Añadir pruebas directas y de integración para aceptación, rechazo, pendientes, ambigüedad, revisión antigua, evidencia y Unicode.
- [x] Ejecutar y verificar typecheck/build, suite completa Área 2, integración Área 2→3 y matriz global 1→2→3 en `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`: Área 2 574/574, Área 3 1022/1022, E2E 2→3 15/15; matriz global Área 1 662/662, Área 2 574/574, Área 3 1022/1022 y E2E 21/21. Ambos workflows success. Las fallas posteriores en la suite de Área 3 se registran en la bitácora y no se atribuyen a esta carpeta.
- [ ] Añadir autenticación/verificación externa del revisor; por ahora `reviewerId` es caller-attested.
- [ ] No cerrar NAR-007/NAR-008: faltan corpus anotado, múltiples agentes, voz pasiva, discurso referido, análisis sintáctico, precisión/recobrado y validación lingüística.

### Incidencias y validación CI — 0.12.21

- [x] Corregir el tipo faltante `NarrativeActionRelationDiscoveryResult` importado por el handler; el primer typecheck señaló además dos parámetros implícitos any derivados de ese tipo no resuelto.
- [x] Corregir fixtures de ambigüedad con dos entidades homónimas; el marcador de negación usado inicialmente no generaba sujeto compartido detectable en ese ejemplo.
- [x] Corregir fixture UTF-16 para que el emoji anteceda a una segunda oración válida, en vez de bloquear el ancla al inicio de la oración.
- [x] Alinear expectativas del planificador: estado global `partial` con la etapa `action-relation-review` `blocked` por falta de decisiones.
- [x] Verificar CI final 2→3 #46509840151 y global #46509840114: ambos success; Área 2 574/574; Área 3 1022/1022; Área 1 global 662/662; E2E 15/15 y 21/21.
- [ ] Integrar autenticación/verificación externa del revisor; `reviewerId` sigue caller-attested.
- [ ] No cerrar NAR-007/NAR-008: se necesita análisis sintáctico, corpus anotado, precisión/recobrado y validación lingüística.

## Rerun de CI tras el cierre documental — 0.12.21

El commit documental `18b624023977c87b06f197aa0b97bdae36b834b4` volvió a ejecutar ambas matrices sin cambiar código de producción:

- Área 2→3 [#46510694375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510694375): **success**; typecheck/build aprobado; Área 2 **574/574**, Área 3 **1027/1027**, integración **15/15**, fail 0 y skipped 0.
- Matriz global 1→2→3 [#46510694371](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510694371): **success**; typecheck/build de las tres áreas; Área 1 **662/662**, Área 2 **574/574**, Área 3 **1027/1027**, integración global **21/21**, fail 0 y skipped 0.
- SHA sometido a estas ejecuciones: `18b624023977c87b06f197aa0b97bdae36b834b4`. Es un commit documental sobre el mismo código validado en `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`.
- Los fallos transitorios registrados en las ejecuciones intermedias de Área 3 (#465099… y #465101…) no se reprodujeron en esta repetición. El código y las pruebas de `3/` no fueron modificados por el commit documental; no se atribuye aquella variabilidad al módulo de revisión de Área 2.

## 2-NAR-021-ACTION-RELATION-GRAPH-PROJECTION-01 — primera proyección documental (0.12.22)

**Prioridad:** P1 · **Dependencia:** `2-NAR-007-ACTION-RELATION-REVIEW-DAG-01`.

- [x] Añadir contrato de salida versionado `narrative.action-relation-graph-projections` 1.0.0.
- [x] Implementar nodos opacos de persona/objeto y aristas de asociación agente–acción–objeto aceptadas por revisión humana.
- [x] Conservar IDs de candidatos fuente, documento/revisión, metadatos de revisión y evidencias exactas.
- [x] Excluir rechazados/pendientes, conservando sus contadores y omisiones.
- [x] Validar revisión, proyecto, decisión, IDs, duplicados, evidencia UTF-16 y contadores.
- [x] Añadir etapa DAG runner-only posterior a `action-relation-review`, con presupuesto 1.000/5.000 aristas.
- [x] Ejecutar typecheck/build, suite completa de Área 2, CI 2→3 y global 1→2→3 en `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`: Área 2 587/587; Área 3 1030/1030; E2E 2→3 15/15; matriz global Área 1 687/687, Área 2 587/587, Área 3 1030/1030 y E2E 21/21; ambos workflows success.
- [ ] Mantener NAR-021 como parcial: faltan grafo integral, persistencia, historial, consultas, estados, tiempo, contradicciones y actualización incremental.
- [ ] No declarar roles sintácticos, causalidad ni cobertura de nuevos idiomas sin parser/corpus validado.

### Validación CI final de la proyección NAR-021 — 0.12.22

SHA validado: `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`.

- **Typecheck/build:** aprobados en las matrices Área 2→3 y global 1→2→3.
- **Área 2→3:** [run #46514401857](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401857), success. Área 2 **587/587**, Área 3 **1030/1030**, integración **15/15**, fail 0, skipped 0.
- **Matriz global:** [run #46514401499](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401499), success. Área 1 **687/687**, Área 2 **587/587**, Área 3 **1030/1030**, integración global **21/21**, fail 0, skipped 0.
- **Incidencias corregidas:** fixture inicial mezclaba dos verbos/objetos en la misma oración y el extractor los marcaba como ambiguos; se separaron en dos cláusulas coordinadas independientes. Se actualizaron las expectativas de versión/contratos a 0.12.22. El reader del grafo rechazaba la fecha porque su patrón ISO 8601 estaba doblemente escapado; se corrigió para reconocer dígitos y conservar la exigencia de zona horaria.
- **Estado:** validado por CI; no se ejecutó npm localmente.

**Alcance no cerrado:** NAR-021 sigue parcial. Esta entrega no persiste ni consolida el grafo, no modela todas las familias de eventos/relaciones/estados/tiempo/conocimiento y no deduce roles sintácticos, causalidad ni canon.

## Agregación multi-documento del grafo revisado — 0.12.23

**ID:** 2-NAR-021-ACTION-RELATION-GRAPH-AGGREGATION-01.

- [x] Incorporar action-relation-graph-aggregation como etapa runner-only posterior a action-relation-graph-projection.
- [x] Exigir que narrative.action-relation-graph-projections proceda del handler de proyección ejecutado en el mismo run.
- [x] Emitir narrative.action-relation-graphs 1.0.0, scope documents, ligado a todos y solo los documentos/revisiones seleccionados.
- [x] Deduplicar nodos opacos exclusivamente por proyecto + tipo + referenceId, sin fusionar personas con objetos ni resolver alias.
- [x] Mantener una arista distinta por candidato/documento/revisión y preservar evidencias, IDs upstream y metadatos de revisión.
- [x] Revalidar pertenencia de proyecto, snapshots, revisiones, enlaces de nodos, IDs, spans UTF-16, contadores y omisiones.
- [x] Añadir límites de 1.000 aristas / 2.000 nodos / 1.000 documentos por defecto y máximos 5.000 / 10.000 / 1.000; suprimir el artefacto cuando se supera un presupuesto.
- [x] Añadir pruebas unitarias de agregación multidocumento y pruebas de recorrido DAG/planificador/registro/runtime.
- [x] Ejecutar y registrar CI final de Área 2, Área 2→3 y matriz global sobre el commit 42668c3c9b5b9120171d492e0467151bdaf86283 (2026-11-30): A2 604/604, A3 1036/1036, A1 745/745 y E2E global 21/21; sin fallos ni omitidas.
- [ ] Ampliar el grafo a otras familias narrativas con esquemas separados, evidencia y decisiones humanas.
- [x] Implementar historial temporal/incremental append-only y deltas por documento como estado serializable; la persistencia física transaccional del host sigue pendiente.
- [x] Mantener explícito el estado parcial de NAR-021 y no deducir identidad semántica, causalidad o canon.


## Avance NAR-021 — historial versionado del grafo (0.12.24)

- [x] Añadir estado de historial append-only por proyecto, con secuencia y enlace al snapshot anterior.
- [x] Conservar grafos completos y mapa exacto de revisiones por snapshot.
- [x] Calcular deltas documentales de aristas/nodos y distinguir avance de texto, revisión humana y ausencia de cambio.
- [x] Hacer idempotente la repetición de un grafo exacto y rechazar regresiones de revisión.
- [x] Validar contratos, secuencia, proyecto, referencias, evidencia estructural y presupuestos acumulados.
- [x] Exponer etapa DAG dependiente del agregado del mismo run, con estado histórico explícito aportado por el caller.
- [x] Documentar que el módulo no guarda en disco/BD; el host persiste mediante compare-and-swap usando `lastSequence`.
- [x] Ejecutar typecheck/build, suite completa, CI 2→3 y matriz 1→2→3: SHA `4c585869f8a5d69ea94a9dd7241076426586a05a`; Área 2→3 A2 621/621, A3 1046/1046, integración 15/15; matriz global A1 830/830, A2 621/621, A3 1046/1046, E2E 21/21; ambos workflows success, fail 0 y skipped 0.
- [x] Implementar puerto de almacenamiento host-injected 1.0.0, carga/rehidratación estricta, CAS, reintentos acotados e idempotencia; validar grafo/budgets antes de I/O.
- [x] Añadir pruebas de recuperación JSON, pérdida de confirmación, dos escritores iguales/distintos, corrupción y agotamiento de conflictos.
- [ ] Integrar el puerto en el backend real del anfitrión; probar transacción durable, autorización, aislamiento, cierre abrupto, backup y restauración.
- [ ] Extender a eventos, estados, conocimiento, tiempo y otras relaciones con esquemas separados, revisión explícita y corpus anotado.
- [ ] Añadir evaluación de precisión/recobrado sobre corpus histórico etiquetado.

**Siguiente paso prioritario:** integrar `NarrativeActionRelationGraphHistoryStoragePort` en el almacén real del anfitrión. El adaptador anfitrión debe garantizar CAS atómico durable y permisos por proyecto; después probar cierres reales, pérdida de ACK, recuperación, backup/restore y cuotas. Área 2 no debe implementar ni importar ese backend.


## NAR-021 — Puerto transaccional de historial (0.12.25)

**ID:** `2-NAR-021-ACTION-RELATION-GRAPH-STORE-PORT-01`.

- [x] Definir contrato versionado de `read(projectId)` con estado encontrado/no encontrado y token opaco.
- [x] Definir `compareAndSwap` atómico sobre token esperado y estado completo; exigir token nuevo al confirmar.
- [x] Exponer carga/revalidación de estado serializado, devolviendo estructuras separadas e inmutables.
- [x] Exponer append con validación de grafo/budget anterior a I/O, idempotencia, relectura y retry al recibir conflicto CAS.
- [x] Acotar reintentos (default 8, máximo 32) y fallar explícitamente al agotarse.
- [x] Propagar errores de almacenamiento de resultado ambiguo; documentar reload/replay seguro tras pérdida de ACK.
- [x] Añadir 14 pruebas con puerto in-memory de CAS, incluyendo escrituras concurrentes del mismo grafo y de vistas diferentes.
- [x] Ejecutar typecheck/build y suites de Área 2→3: [#46535853723](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46535853723), SHA dca424b25c5c3953be86ca8fb0e622acfb45591d; Área 2 635/635, Área 3 1054/1054, integración real 15/15; success, fail 0, skipped 0.
- [x] Ejecutar matriz global 1→2→3: [#46536089437](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536089437), SHA a256a3e864218b87b1ddfc848c5ecff25dda5a8f; typecheck/build de las tres áreas; Área 1 842/842, Área 2 635/635, Área 3 1054/1054, E2E 21/21; success, fail 0, skipped 0.
- [ ] Conectar la implementación real del puerto al backend de proyectos del anfitrión; verificar atomicidad durable, autorización, aislamiento, backup/restore y caída abrupta.
- [ ] Mantener límites de historial: no introducir poda o compactación destructiva sin nueva política/contrato.
- [ ] Extender a otras familias narrativas únicamente con evidencia y decisiones humanas separadas.

**Límite expreso:** la prueba en memoria acredita el coordinador contra un puerto CAS conforme al contrato; no demuestra que el backend de producción del anfitrión cumpla durabilidad ni permisos.


### Cierre de validación CI — NAR-021 almacenamiento 0.12.25

SHA 2→3: dca424b25c5c3953be86ca8fb0e622acfb45591d. SHA global: a256a3e864218b87b1ddfc848c5ecff25dda5a8f. Entre ambos, los cambios fueron solo en 1/ y 3/.

- [x] A2→3: [#46535853723](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46535853723) success; typecheck/build, Área 2 635/635, Área 3 1054/1054, integración 15/15.
- [x] Global 1→2→3: [#46536089437](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536089437) success; typecheck/build; Área 1 842/842, Área 2 635/635, Área 3 1054/1054, E2E 21/21.
- [x] En ambas matrices: fail 0, skipped 0.

**Límite de producto:** el puerto y el coordinador CAS están probados con almacén en memoria. No se da por terminada la persistencia durable hasta que el anfitrión conecte un backend real y demuestre atomicidad, autorización y recuperación física.


## NAR-021 — suite de conformidad para el almacenamiento del anfitrión

**ID estable:** `2-NAR-021-ACTION-RELATION-GRAPH-STORE-CONFORMANCE-01`.

- [x] Crear función de prueba reutilizable que recibe `createClient()` y un prefijo único de proyectos.
- [x] Comprobar forma estricta de respuestas JSON: claves exactas, objetos planos, sin Symbols, getters ni propiedades no enumerables.
- [x] Comprobar lectura inicial de proyectos independientes, commit CAS inicial y lectura completa del estado.
- [x] Comprobar que un cliente nuevo ve el mismo estado/token sobre el backing store compartido.
- [x] Comprobar aislamiento entre dos proyectos.
- [x] Comprobar rotación de tokens y rechazo de CAS con token obsoleto sin modificar datos.
- [x] Ejecutar dos CAS simultáneos desde clientes distintos y exigir un único ganador.
- [x] Rechazar la escritura de estado con projectId distinto a la clave de almacenamiento.
- [x] Añadir pruebas de la suite frente a backend en memoria correcto, CAS defectuoso y factory que devuelve almacenes aislados.
- [x] Ejecutar typecheck/build y suites 2→3 en [#46538026641](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46538026641), SHA `1fdd65f824523ae70b893c09d49e5a0803614578`: Área 2 638/638, Área 3 1058/1058, integración 15/15; success, fallos 0, omitidas 0.
- [x] Ejecutar matriz global en [#46538026615](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46538026615), mismo SHA: Área 1 850/850, Área 2 638/638, Área 3 1058/1058, E2E 21/21; typecheck/build correctos, success, fallos 0, omitidas 0.
- [ ] Ejecutar la suite desde el adaptador real del anfitrión; conservar SHA y versión del backend.
- [ ] Ejecutar recuperación real tras cerrar/reabrir el proceso, además de fallos abruptos, pérdida de ACK, permisos, backup/restore y cuotas.

**Límite:** el helper valida el contrato del puerto, no fsync/durabilidad física ni autenticación. La integración de producción sigue siendo responsabilidad del anfitrión.


## NAR-021 — grafo separado de eventos de objetos revisados (0.12.26)

**ID estable:** `2-NAR-021-OBJECT-EVENT-GRAPH-01`.

- [x] Definir nodos de evento y referencias opacas de objeto/personaje/lugar con IDs deterministas y aislados por proyecto.
- [x] Definir aristas de participante con roles tipados: object, holder, location, from-holder, to-holder, from-location y to-location.
- [x] Exigir evidencia literal UTF-16 del mismo snapshot/revisión y metadatos caller-attested del revisor.
- [x] Proyectar solo eventos `supported` resultantes de decisiones `confirmed` emitidas por `object-event-review` en el mismo DAG.
- [x] Excluir ambiguos/rechazados/pendientes del grafo, manteniendo contadores y resúmenes de revisión.
- [x] Agregar múltiples documentos con cobertura exacta de revisiones y deduplicación de referencias por (projectId, kind, referenceId).
- [x] Añadir budgets de documentos/eventos/nodos/aristas y no publicar agregados incompletos.
- [x] Registrar módulos `object-event-graph-projection` y `object-event-graph-aggregation`, contratos 1.0.0 y artefactos documents-scoped.
- [x] Añadir 10 pruebas unitarias del grafo, 5 pruebas de handlers, 2 pruebas del registro y 1 prueba de planificación.
- [x] Ejecutar typecheck/build, suite completa de Área 2, integración 2→3 y matriz global 1→2→3 sobre SHA `3e67918b95845c32374717546cdd6686ca056cf8`: [2→3 #46541567563](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46541567563), Área 2 656/656, Área 3 1069/1069, integración 15/15; [global #46541567686](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46541567686), Área 1 856/856, Área 2 656/656, Área 3 1069/1069, E2E 21/21; ambas success, fail 0, skipped 0.
- [ ] Añadir familias de estado, conocimiento, tiempo/intervalos y relaciones con evidencia y revisión explícita.
- [ ] Diseñar un sobre transversal versionado antes de unir eventos al grafo/historial de relaciones existente.
- [ ] Persistir la nueva familia mediante el backend host real una vez coordinada su integración y autorización.

**Límite:** el orden `chronologyOrder` pertenece a un `timelineId`; esta versión no compara cronología entre documentos ni infiere simultaneidad, duración, causalidad, identidad o canon. La familia aún no se almacena en el historial CAS de relaciones.


## Avance 0.12.27 — sobre transversal versionado NAR-021

**ID:** `2-NAR-021-CROSS-FAMILY-ENVELOPE-01`. **Estado:** implementación y 10 escenarios de prueba añadidos; CI pendiente para el SHA de esta entrega.

- [x] Definir un contrato de sobre 1.0.0 con scope explícito `known-reviewed-families`, IDs de esquema y discriminadores para `action-relation` y `object-event`.
- [x] Conservar los agregados completos en entradas independientes; no aplanar ni fusionar IDs, nodos, aristas o afirmaciones entre familias.
- [x] Validar proyecto, orden de documentos, mapa completo de revisiones, artefactos/versions de familia, resúmenes, contadores y relaciones de nodos/aristas.
- [x] Validar offsets UTF-16 estructurales y metadatos de procedencia; documentar que la igualdad literal excerpt↔texto sigue garantizada por los agregadores de origen y no se reevalúa sin snapshots.
- [x] Declarar `complete` solo cuando estén las dos familias admitidas actualmente y `partial` cuando falte alguna; rechazar un sobre vacío.
- [x] Añadir copia JSON defensiva e inmutable con límites de profundidad, cantidad de valores y presupuesto de texto.
- [x] Exportar la API y declarar la capacidad programática en el adaptador; no presentar el sobre como operación DAG ni handler.
- [x] Añadir 10 casos positivos, negativos y adversariales en `tests/narrative-graph-envelope.test.mjs`.
- [ ] Ejecutar typecheck, build y suite completa de Área 2 sobre el SHA final; registrar resultados y corregir cualquier incidencia.
- [ ] Ejecutar matrices 2→3 y global 1→2→3; no marcar validado hasta que ambos workflows concluyan sobre el SHA correspondiente.

**Límites:** el sobre no implementa persistencia/CAS, auth, historial de la familia de eventos ni familias de estado/tiempo/conocimiento. Tampoco hace fusión semántica, deduplicación inter-familia, inferencia temporal/casual o expansión de cobertura lingüística.

**Siguiente paso técnico:** después de validar esta entrega, diseñar la siguiente familia (estado/posesión temporal o conocimiento explícito) con evidencia y decisiones humanas propias antes de alterar el historial. La integración durable seguirá requiriendo al host y su backend real.


## 9. Evaluación de adquisición con gold — DATA-EVAL-30

Los resultados de `evaluateSourceAcquisitionGold` deben revisarse por idioma, variante y familia. El estado `measured` no equivale a superar un umbral; no promediar ni compensar un idioma con otro. Una familia sin señales solo puede figurar como cero si el revisor la adjudicó explícitamente. No ejecutar sobre train/dev para calibrar y reportar la misma medición; test debe permanecer separado. Los diez tests del evaluador son sintéticos y no satisfacen G-EXTRACT-30.


**Cierre técnico adicional DATA-EVAL-30:** cada snapshot test ahora declara `languageTag` y se rechaza si no coincide con la variante del gold. Los mínimos de documentos, fuentes y géneros se verifican por variante BCP 47. La suite focalizada queda en 12 grupos sintéticos. La adquisición real sigue pendiente.


## Enmienda DATA-EVAL-30 — trazabilidad del archivo y revisión por variante

La versión de código final 0.1.0 añade dos controles obligatorios:

1. Cada documento del manifiesto gold debe identificar `sourceResourceId` y `sourceSha256` (64 caracteres hexadecimales) del recurso binario original auditado por Área 1. Cada snapshot test debe traer los mismos valores y ambos deben coincidir con el manifiesto. El evaluador no recalcula ni autentica el hash; el SHA-256 debe provenir del intake/auditor de Área 1.
2. La revisión del gold deja de ser global: el manifiesto incluye un registro de revisión por cada tag BCP 47. Cada registro requiere dos referencias distintas de revisores, fecha, evidencia y adjudicación. Una variante sin su propia revisión se rechaza. La competencia de los revisores y la autenticidad de contratos son referencias caller-attested.

La suite final alcanza **14 grupos de pruebas sintéticas**, incluidos desacuerdo de tag/variante, falta de revisión por variante y mismatch de resource ID/SHA-256. Estos tests verifican los controles del evaluador; no sustituyen datos reales ni una evaluación lingüística.


## Prioridad P0 inmediata — DATA-09 numéricos (paquete 0.12.36)

La subcapacidad DATA-09 está implementada en el observador directo y conectada al evaluador gold. Typecheck/build/suite/CI del commit 0.12.36 completados en success: [Área 2→3 #46562843172](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46562843172) y [global 1→2→3 #46562842963](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46562842963). Siguiente: preparar corpus propios o encargados con derechos por idioma y variante, anotar los spans numéricos (incluidos vacíos adjudicados), medir sobre test separado y ampliar los bloques Unicode desde brechas demostradas.

No cambiar G-DATA-30 ni G-EXTRACT-30 por tener pruebas técnicas sintéticas. Siguiente prioridad: conseguir corpus reales autorizados y evidencia de Área 1; posteriormente ejecutar el evaluador por idioma × variante × familia, sin promedios globales.


## Prioridad P0 inmediata — DATA-10 recepción de documentos originales

La entrada de Área 2 permite observar lotes después de su recepción autorizada: suministrar `targetVariantTags` desde los 30 manifiestos de Área 1 (97 tags actuales), snapshots canónicos, referencias verificadas y aprobaciones humanas. El informe muestra explícitamente variantes no recibidas, parciales, fuentes, particiones y familias. DATA-10 no descarga ni genera documentos.

Próxima dependencia real: el responsable de adquisición debe localizar/encargar creadores humanos para cada variante, resolver derechos y privacidad, recibir archivos originales en almacenamiento privado y ejecutar `npm --prefix 1 run stage:own-data` + `npm --prefix 1 run audit:own-data`. No copiar obras o contratos al repositorio público. Después, usar el batch con los datos aprobados y crear gold independiente por variante.

CI del paquete 0.12.37 pendiente al registrar esta planificación. G-DATA-30 0/30; G-EXTRACT-30 0/30 integral; interpretación BLOQUEADA.


## Cierre de CI DATA-10 — commit `eaa533d08be38ed61a743b6d5a1d928de185c9f9`

Validación completada el 2026-12-01 UTC sobre el código DATA-10:
- [Área 2→3, workflow #46565471336](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565471336): **success**; typecheck/build; Área 2 777/777, Área 3 1152/1152, integración 2→3 15/15; fallos 0, omitidas 0.
- [Matriz global 1→2→3, workflow #46565471194](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565471194): **success**; typecheck/build de las tres áreas; Área 1 923/923, Área 2 777/777, Área 3 1152/1152, integración global 21/21; fallos 0, omitidas 0.

**Interpretación correcta del resultado:** queda validada la compilación y la suite de software del receptor de lotes. No queda validada la obtención de corpus. Los tests de DATA-10 emplean fixtures sintéticas para verificar el programa y no son corpus reales. El CI no cambia ningún contador de recursos.

**Estado real al cierre:** manifiestos Área 1 con `resources: []` en 30/30; originales aceptados 0/97 variantes; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; interpretación bloqueada. El avance técnico no debe comunicarse como avance de adquisición.

**Próxima tarea P0:** incorporar material fuente original y autorizado al intake privado de Área 1 y registrar su evidencia real. No crear más extractores ni promover fixtures para hacer subir contadores. Una prueba técnica aprobada no sustituye un recurso de origen.


## DATA-11 — entrada ejecutable local de corpus JSONL (paquete 0.12.38)

Se implementa el puente ejecutable Área 1 → Área 2 para los recursos reales ya recibidos localmente. `npm --prefix 2 run ingest:own-data -- --project-id ID` recorre el registro de 30 paquetes, abre sus manifiestos y procesa recursos staged `literary-corpus`, `dialogue-corpus` y `gold-evaluation` en JSONL. Lee bytes originales, valida rutas/archivos regulares, SHA-256 y byteLength, decodifica UTF-8 de manera estricta y vuelve a calcular digest por documento. Cada documento pasa por las 14 familias propias de observación de superficie.

El informe entrega filas por idioma y tag objetivo, recibos por documento sin texto, familia, hashes, fuentes, titulares, géneros, particiones, contadores, recursos pendientes/aprobados/bloqueados y omisiones. Los 97 tags se obtienen de los manifiestos en tiempo de ejecución; no se hardcodean como lista fija. Recursos `pending` pueden ser observados para depuración pero no suman cobertura aprobada. No se modifica Área 1, no se suben corpus ni contratos, no se descargan textos y no se generan ejemplos.

**Comando:** `npm --prefix 2 run ingest:own-data -- --project-id motor-literario --output /tmp/motor-literario-ingestion-report.json`. El reporte debe guardarse fuera del repositorio porque puede incluir IDs y referencias privadas, aunque excluye el texto del manuscrito.

**Estado al registrar:** implementación y pruebas añadidas; typecheck/build/CI del paquete 0.12.38 pendientes de ejecución. El repositorio sigue sin paquetes locales staged con recursos. El comando es la entrada efectiva; hasta que haya archivos originales locales autorizados su salida seguirá indicando 0 documentos. G-DATA-30 y G-EXTRACT-30 no cambian.


## PROPIO-02 — Enmienda obligatoria: contenido 100 % original, sin terceros (2026-11-30)

**Decisión del propietario:** no incorporar contenido de terceros bajo ninguna finalidad, incluidos corpus, textos, datos abiertos, dominio público, obras licenciadas, scraping, traducciones ajenas, fixtures, validación, test o evaluación. Solo se admiten textos escritos originalmente dentro del proyecto y con titularidad del proyecto. DATA-10 acepta únicamente `project-created`; DATA-11 únicamente `project-authored`; JSONL solo `rightsBasis: author-owned`. El texto generado por IA debe marcarse como tal y no puede suplantar autoría humana ni corpus empírico. Área 1 aún permite históricamente `project-commissioned` en su CLI; se registra como pendiente de alineación en su área propietaria. Ver `docs/PROPIO_02_CONTENIDO_100_ORIGINAL.md`.

**Código actualizado en esta área:** DATA-10 y DATA-11 rechazan `project-commissioned` y licencias/permisos directos de terceros; se añadieron pruebas negativas específicas. La secuencia no cambia: adquisición propia en 30 idiomas primero, interpretación después.

## Continuidad P0 — corrección de DATA-11 y retorno a adquisición real

- [x] Corregir la fixture positiva de DATA-11 para que declare `author-owned`, sin cambiar la regla de procedencia.
- [x] Añadir una prueba local de escaneo que verifica que `direct-permission` queda bloqueado.
- [ ] Cerrar CI del commit de corrección y registrar cifras exactas de Área 2.
- [ ] Recibir y procesar originales creados por autores internos del proyecto, desde el intake local privado. No usar material externo, encargado, traducido ni sintético como dato empírico.
- [ ] Mantener G-DATA-30 y G-EXTRACT-30 en 0/30 hasta que cada idioma/variante tenga recursos y evidencia reales suficientes. La interpretación continúa bloqueada.

Los tests de esta corrección son fixtures sintéticas propias; validan el rechazo de procedencia, no adquisición lingüística ni cobertura 30/30.

## Cierre de la corrección DATA-11 — 2026-11-30

- [x] Fixture positiva corregida a `rightsBasis: author-owned`.
- [x] Regresión local que bloquea `direct-permission`.
- [x] Typecheck/build de CI aprobados.
- [x] Área 2: 797/797 pruebas aprobadas.
- [x] Integración 2→3: 15/15 aprobada; integración global: 21/21 aprobada.
- [ ] Incidencias de las suites de Áreas 1 y 3 pendientes en sus carpetas propietarias; no modificar rutas ajenas desde Área 2.
- [ ] Retomar adquisición de originales internos desde intake local privado. Sin originales recibidos, los contadores permanecen en cero.

Los detalles de los workflows, fallos externos y límite de originalidad están en `ESTADO_Y_PROGRESO.md` y `BITACORA_DE_DESARROLLO.md`.


## Continuidad P0 — DATA-11 0.2.0, cierre seguro de la CLI

- [x] Hacer que `empty` devuelva código 3 y `partial` código 4, conservando el informe.
- [x] Exponer el código de proceso en el JSON guardado y resumen de stdout.
- [x] Agregar pruebas de estados y recorrido CLI vacío/parcial.
- [x] Mantener la lectura de solo lectura, sin cambios en Área 1 ni incorporación de dependencias.
- [ ] Ejecutar CI de paquete 0.12.39 y registrar typecheck/build/pruebas exactas.
- [ ] Recibir corpus originales internos en el staging privado de Área 1; sin esos archivos, no se puede aumentar la cobertura real.
- [ ] Mantener G-DATA-30 y G-EXTRACT-30 en 0/30 hasta que existan recursos y extracción gold demostrables en todos los idiomas/variantes. No iniciar interpretación.

Los casos de prueba usan datos temporales sintéticos y no cuentan como corpus ni avance lingüístico.


## Corrección de DATA-11 0.2.0 — inicialización del código CLI

- [x] Corregir la falta de inicialización de `exitCode` antes de generar el informe/resumen.
- [x] Mantener el mapeo fail-closed y los informes de empty/partial.
- [ ] Confirmar CI del commit correctivo y registrar resultados exactos.


## Ajuste de fixture de DATA-11 0.2.0

- [x] Corregir expectativas CLI para calcular el total de variantes desde la fixture (39 tags), sin atribuirle los 97 tags del inventario real.
- [x] Mantener auditado por separado el inventario remoto real: 97 tags en 30 manifiestos y cero recursos corpus.
- [ ] Confirmar nueva CI de Área 2 y registrar resultados.


## DATA-12 — recepción de semilla léxica (0.1.0)

- [x] Confirmar 30 JSONL y 16 filas por idioma (480 registros).
- [x] Crear parser/validador separado de corpus narrativo.
- [x] Verificar bytes, SHA-256, esquema, unicidad, idioma, variante y procedencia.
- [x] Mantener informes sin lemas/glosas/definiciones ni efecto sobre gates.
- [ ] Validar CI del commit DATA-12 y registrar cifras exactas de Área 2.
- [ ] Completar las 67 variantes aún sin semilla léxica propia.
- [ ] Incorporar revisión lingüística competente; no inventar revisores ni aprobar borradores.
- [ ] Mantener G-DATA-30/G-EXTRACT-30 bloqueadas hasta cumplir todas las familias/variantes y gold. No iniciar interpretación antes.


## DATA-12.1 — endurecimiento de trazabilidad

- [x] Exigir referencias internas de titularidad, creador y fuente, y fecha declarada.
- [x] Exigir coincidencia exacta entre bytes y decodificación UTF-8 estricta.
- [x] Mostrar en el resumen CLI los conteos separados de corpus y léxico.
- [ ] Confirmar CI posterior a DATA-12.1.


DATA-12.1 CI detectó que `TextDecoder` no forma parte de las bibliotecas TypeScript configuradas para Área 2. Se eliminó esa referencia del módulo; la CLI conserva la decodificación UTF-8 fatal y el módulo mantiene la doble verificación SHA-256/byteLength.


## DATA-12.2 — compatibilidad core + expanded

- [x] Auditar los 30 manifiestos: dos recursos léxicos por idioma base.
- [x] Admitir las dos etiquetas exactas de autoría AI-assisted presentes en los recursos core/expanded.
- [x] Rechazar mezclas de etiquetas de autoría dentro de un mismo recurso.
- [x] Reescribir la prueba en vivo para derivar conteos y hashes desde todos los JSONL del checkout.
- [x] Verificar que el informe no incluya lemas, glosas ni definiciones.
- [ ] Cerrar CI del paquete 0.12.41 con la expansión y comprobar integración.
- [ ] Completar recursos originales para variantes regionales, sin reutilizar texto base como si fuera variante.
- [ ] Obtener revisión lingüística competente para cada idioma; mantener pending hasta entonces.
- [ ] Crear las otras 13 familias propias por variante y completar corpus/evaluación antes de habilitar interpretación.


## DATA-12.3 — campo opcional semántico

- [x] Admitir únicamente `semanticScopeEs` como extensión opcional del esquema de entrada.
- [x] Validar cadena no vacía y Unicode bien formado cuando aparezca.
- [x] Mantener rechazo de propiedades no declaradas.
- [ ] Confirmar el test en vivo para los 60 recursos de Área 1.


## DATA-12.4 — baseline verificado de la semilla léxica

- [x] Confirmar los 30 archivos core: 16 entradas cada uno (480).
- [x] Confirmar los 30 archivos expanded: 32 entradas cada uno (960).
- [x] Verificar el total de 60 recursos y 1.440 entradas.
- [x] Fijar el baseline en la prueba end-to-end, derivado y contrastado contra los archivos reales.
- [x] Confirmar CI de Área 2: build/typecheck y 811/811 pruebas correctas.
- [x] Confirmar integración real Área 2→3.
- [ ] Conseguir revisión lingüística competente para 30 idiomas; conservar estado pending hasta entonces.
- [ ] Crear recursos propios para las 67 variantes restantes y 13 familias aún no recibidas.
- [ ] Recibir corpus literarios/dialogales originales y evidencia de autoría; no iniciar interpretación antes de los gates P0.



## DATA-12.5 — cierre de CI del baseline 0.12.43 (2026-12-01)

Commit verificado: `1db53815eb8130d98f4d25c3d0adb7a7c06e745e`.

- Área 2: typecheck/build correcto.
- Suite Área 2: **811/811 aprobadas, 0 fallidas**. La prueba en vivo valida 30 paquetes, 60 JSONL, 1.440 registros, los digests y el aislamiento del contenido.
- Integración real Área 2→3: aprobada.
- Workflow general: fallido por tests externos al alcance `2/`. Área 1: prueba CLDR de integridad con varios SHA-256 discrepantes y prueba UCD con inventario esperado 28 frente a 29 y un SHA-256 distinto. Área 3: prueba regional `zh-Hans` falla al exigir un texto/variante presente.
- Ningún archivo fuera de `2/` fue modificado por esta entrega. No se corrigieron ni ocultaron fallos de otras áreas.

**Estado de producto:** 1.440 borradores léxicos AI-assisted recibidos y estructuralmente verificados; 0 aprobados por hablantes nativos; 0 documentos de corpus literario/dialogal recibidos por este intake; 30/97 variantes y 1/14 familias. La adquisición total y la interpretación siguen bloqueadas.


## DATA-13 — intake de muestras propias orthography-unicode (2026-12-01)

- [x] Auditar los 30 manifiestos: un JSONL orthography-unicode por idioma base.
- [x] Verificar seis tipos distintos por recurso y 180 muestras publicadas.
- [x] Implementar validador separado del léxico y del corpus narrativo.
- [x] Validar SHA-256, byteLength, UTF-8, procedencia, privacidad, idioma, variante base, scripts y dirección.
- [x] Recalcular codePoints y codePointCount desde el texto literal, sin normalizar ni modificar muestras.
- [x] Integrar la familia al comando ingest:own-data y a los contadores del informe, sin exponer texto ni notas.
- [x] Extender el test vivo para verificar los 90 JSONL (60 léxicos y 30 ortográficos) de los 30 paquetes.
- [x] CI commit f3d440f: build/typecheck correcto, 818/818 pruebas de Área 2 y prueba real 2→3 aprobadas.
- [ ] Obtener revisión lingüística competente para los 30 idiomas; mantener pending hasta que exista evidencia revisora real.
- [ ] Incorporar recursos propios para las 67 variantes regionales sin asumir equivalencia con la variante base.
- [ ] Crear/recibir las otras 12 familias originales por variante con procedencia y revisión admisibles.
- [ ] Recibir corpus literarios/dialogales originales para extracción y evaluación gold.
- [ ] Mantener G-DATA-30 y G-EXTRACT-30 cerradas hasta demostrar cobertura integral. No iniciar interpretación.


## DATA-13.1 — auditoría de coherencia de muestra multi-escritura

Se amplía DATA-13 para no limitarse a comprobar la presencia de una etiqueta. El intake analiza la muestra etiquetada `mixed-script-sample` con un clasificador determinista propio y rangos internos acotados para 13 escrituras. Exige como señal mínima reconocible dos escrituras de letras distintas; números, puntuación, marcas y espacios no cuentan como segunda escritura. Si no detecta dos escrituras, registra una advertencia de calidad, conserva el recurso en `pending-review` y no cambia `gateEffect: none`.

La auditoría viva de los 30 recursos ortográficos encuentra 16 advertencias en el snapshot actual: `cs, da, de, en, es, fr, id, it, nl, no, pl, pt, ro, sv, tr, vi`. El reporte solo incluye scripts reconocidos, recuento y código de advertencia; no expone texto, notas, sampleId ni puntos de código. Los otros 14 recursos muestran al menos dos escrituras reconocibles en su muestra mixta. El clasificador es parcial y no equivale a cobertura Unicode completa.

- [ ] Corregir o revisar las 16 muestras mixtas con advertencia en sus paquetes propietarios. Área 2 no modifica recursos de Área 1.
- [ ] Mantener las advertencias como pendientes y no aumentar aprobaciones ni cobertura empírica por esta auditoría.


### Cierre de DATA-13.1 — CI del paquete 0.12.47

- [x] Implementar auditoría limitada de señales para la etiqueta multi-escritura.
- [x] Corregir la validación del prefijo de `sampleId` contra el idioma base.
- [x] Añadir pruebas unitarias de advertencia, scripts no latinos y privacidad.
- [x] Verificar en vivo los 30 paquetes y las 16 advertencias del snapshot.
- [x] Typecheck/build Área 2 y suite **821/821** correctos.
- [x] Integración real Área 2→3 **15/15** y cruzada 1→2→3 **21/21**.
- [ ] Revisar/corregir las 16 muestras con warning en sus paquetes propietarios mediante revisión autorizada; Área 2 no altera archivos de Área 1.

Los fallos de los workflows globales en las suites de Área 1 y Área 3 deben tratarse en sus áreas propietarias; no están contabilizados como fallos de Área 2.


## DATA-14 — aceptación del idioma declarado en el límite documental

El snapshot general ahora acepta exactamente los 30 códigos base definidos por el proyecto y `und`. Se eliminó la divergencia con el observador de superficie, que ya utilizaba esos 30 códigos. La aceptación es solo de entrada y etiqueta declarada: no infiere idioma ni habilita por sí misma interpretaciones o extractores no implementados. Las pruebas sintéticas no se contabilizan como datos reales.

**Puertas sin cambio:** G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30. La interpretación sigue BLOQUEADA. El siguiente requisito de procedencia es sustituir `caller-attested-not-authenticated` por evidencia de autor y revisores verificable mediante un registro de claves de primera parte, sin secretos en Git ni dependencias/proveedores externos.

- [ ] DATA-14.1: validar la entrada de los 30 códigos en el contrato documental y mantener los extractores no implementados como parciales/no disponibles.
- [ ] DATA-14.2: diseñar atestaciones firmadas de primera parte para creadores y revisores; probar con claves sintéticas sin contar fixtures como corpus.


## Corrección DATA-14.1 — separar el contrato de adquisición del motor legacy (2026-12-01)

La primera implementación DATA-14 amplió `DocumentSnapshot.language` a los 30 códigos. La CI mostró que ese tipo es compartido por extractores de interpretación legacy limitados a es/pt/en/und, lo que produjo errores de compilación al exigir tablas para 30 idiomas. Esa ampliación se corrige en paquete 0.12.54:

- `DocumentSnapshot.language` y `validateDocumentSnapshot` vuelven a permanecer en el contrato legacy `es/pt/en/und`.
- Se introduce `SourceDocumentSnapshot` como tipo separado y explícito para los 30 códigos base.
- `NarrativeSourceSnapshot` y el observador de superficie usan ese tipo específico; su validador de límite de adquisición ya comprueba los 30 códigos declarados.
- La suite viva `source-surface-observations.test.mjs` contiene una muestra por cada uno de los 30 códigos y valida observación de superficie, escritura declarada, preservación literal y capas estructurales.
- Se retira el caso turco de la prueba de `entity-mentions`: ese extractor sigue usando el snapshot legacy y todavía no declara compatibilidad con todos los idiomas. La prueba de case-fold turco permanece en la unidad Unicode propia, separada de la capacidad de interpretación del motor.

Esta corrección habilita **la observación de superficie de fuentes declaradas en los 30 idiomas**, no los extractores semánticos completos. No acredita adquisición de corpus humano, morfología, sintaxis ni interpretación multilingüe. Las puertas G-DATA-30 y G-EXTRACT-30 siguen cerradas.


## DATA-14.1 — resultado CI del contrato separado (commit f0b0395, 2026-12-01)

- Typecheck/build de Áreas 1, 2 y 3: correcto en workflow cruzado.
- Suite de Área 2: **835/835**, 0 fallidas, 0 omitidas.
- Integración real Área 2→3: **15/15**, 0 fallidas.
- Integración cruzada 1→2→3: **21/21**, 0 fallidas.
- Suite Área 3 en los workflows: **1185/1190**, 5 fallidas por validaciones de su catálogo de regiones/variantes (tests 595, 600, 601, 602 y 617).
- Suite Área 1 en flujo cruzado: **934/937**, 3 fallidas en verificación local XML/UCD/hash/licencia (tests 320, 907 y 909).

Los workflows completos siguen en rojo por los fallos de las suites propietarias de Área 1 y Área 3; la compilación, suite e integración de Área 2 quedan verdes. No se modificó ningún archivo fuera de `2/` en DATA-14.1.

**Lectura de cobertura:** el test vivo de la capa de observación de superficie cubre los 30 códigos base, pero esa señal no equivale a corpus humano ni a extracción semántica completa. G-DATA-30 sigue 0/30 y G-EXTRACT-30 sigue 0/30; interpretación BLOQUEADA.


## DATA-14.2 — recibos de corpus distinguen aprobación declarada de revisión autenticada

El importador de corpus JSONL conserva la declaración `resource.review.status`, pero ahora añade `reviewAssurance: caller-attested-not-authenticated` a todos sus recibos. Incluso cuando el manifiesto declara `approved`, el importador advierte explícitamente que no autentica las referencias ni firmas de autor/revisores. `gateEffect` permanece `none`.

Se añade una prueba que entrega un manifiesto con revisión declarada aprobada y verifica que la salida conserve el estado declarado, informe que no está autenticado y no filtre el contenido de los documentos. Esto evita elevar una declaración de manifiesto a evidencia criptográficamente validada. La función Ed25519 existente de `source-acquisition-batch` sigue siendo una API distinta; conectarla al formato de corpus JSONL es una tarea posterior, no se declara realizada.

Paquete 0.12.55. Pendiente CI.


## DATA-14.3 — ingesta firmada del corpus JSONL y CLI de 30 paquetes (2026-12-01)

Paquete actualizado a 0.12.56. La capa Ed25519 de primera parte ya está conectada al recurso JSONL y al recorrido local de los 30 manifiestos. El importador firmado recalcula SHA-256 y longitud de los bytes originales, vincula los metadatos del recurso al payload firmado y exige firma del creador y de todos los revisores declarados. Las claves privadas permanecen fuera de Git; el trust store solo contiene claves públicas y debe administrarse por separado.

La CLI ingest:own-data incorpora --trust-store y --attestations-dir como pareja obligatoria. Sin ambos parámetros, una revisión approved del manifiesto sigue como caller-attested-not-authenticated y no suma a approvedCorpusResourceCount. Con ambos, cada recurso aprobado necesita su sobre de firmas; si falta o no verifica, se bloquea sin fallback. El informe separa declaredApprovedCorpusResourceCount, approvedCorpusResourceCount y pendingCorpusResourceCount, y pasa a partial si quedan recursos sin autenticación.

Validación de código en CI (commit de código anterior a la actualización de versión): typecheck/build de Áreas 2 y 3 correctos; suite de Área 2 853/853; integración real Área 2→3 15/15. Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46581905187. La suite de Área 3 en ese workflow mantuvo cinco fallos de catálogo regional (tests 595, 600, 601, 602 y 617); no se modificó Área 3. Los workflows disparados por la versión 0.12.56 deben confirmarse por separado.

Cobertura no alterada: G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; documentos literarios/dialogales humanos recibidos = 0; interpretación de fase 2 = BLOQUEADA. Los fixtures con texto sintético y claves efímeras verifican el software, no se consideran corpus ni anotación gold.

Siguiente paso: cargar el trust store público que administre el proyecto, obtener sobres reales firmados por los creadores y revisores competentes, recibir recursos originales de forma privada y ejecutar la CLI por idioma/variante. No se debe abrir la fase de interpretación hasta cerrar las puertas de adquisición reales.


## DATA-14.4 — verificación antes de extraer el corpus (2026-12-01)

La siguiente mejora separa la validación del sobre de entrada de la extracción documental. La ruta firmada primero valida manifiesto, idioma, bytes, longitud, SHA-256, equivalencia UTF-8, variantes y titularidad sin parsear líneas; después verifica al creador y a todos los revisores esperados contra el trust store; solo entonces ejecuta la extracción completa. La vía sin firmas continúa marcada como `caller-attested-not-authenticated`.

La prueba usa una firma de revisor ausente junto con un límite de extracción inválido: debe fallar por la atestación antes de llegar al límite. Se prevé paquete 0.12.56; la CI de esta iteración debe confirmarse. El cambio no añade corpus, no abre `gateEffect` y no promueve pruebas sintéticas a datos reales. G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30; interpretación BLOQUEADA.


### Auditoría del registro de idiomas y variantes

La inspección de los manifiestos reales de Área 1 confirma 30/30 paquetes y 97 variantes declaradas. También confirma cero recursos literary-corpus, dialogue-corpus o gold-evaluation en los 30 manifiestos. Esta es la razón material por la que la adquisición de corpus permanece en 0: no se puede extraer texto que aún no se ha recibido ni contar borradores léxicos/ortográficos como corpus narrativo.


## Validación CI de DATA-14.3/14.4 — paquete 0.12.56

En el commit de código 3c960d2, typecheck/build de Áreas 2 y 3: correcto; Área 2: 855/855; integración Área 2→3: 15/15; integración cruzada 1→2→3: 21/21. Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46582335679.

El flujo completo reportó tres fallos en pruebas de referencia de Área 1 (320, 941, 943) y cinco fallos de variantes regionales de Área 3 (595, 600, 601, 602, 617). Ninguno corresponde a Área 2; la integración cruzada pasó. Registro real: 30 paquetes, 97 variantes y cero recursos de corpus literario/dialogal/gold. G-DATA-30 y G-EXTRACT-30 permanecen 0/30.


## DATA-15 — estado de auditoría de lexicon-v0.3.0 (2026-12-01)

- [x] Integrar el registro no registrado y sus 30 archivos en un parser propio de Área 2.
- [x] Validar 960 filas, rutas, UTF-8, Git blob SHA-1, SHA-256, autoría y revisión pendiente.
- [x] Comparar los conceptId con 48 conceptos activos por cada idioma; estado complete solo tras comprobar los 30.
- [x] Integrar el resultado en la CLI sin promocionar el borrador a manifest.resources ni mezclarlo con corpus.
- [x] Dejar pruebas de parser, regresiones de integridad y auditoría viva.
- [ ] Recibir revisión lingüística competente para los 960 términos y expediente de variantes antes de solicitar alta coordinada en Área 1.
- [ ] Continuar la entrada de corpus literario/dialogal original propio para las 97 variantes y la validación gold por familia.

No abrir interpretación; la adquisición empírica sigue bloqueada.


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

## DATA-24 — cierre de regresiones complejas de superficie (paquete 0.12.72)

Área 2 incorpora cinco pruebas sobre 97 tags para secuencias CRLF, VS16, ZWJ, RI, enlaces Indic, citas anidadas, números con separadores, offsets después de emoji y textos largos. CI #46707402776 confirmó build y suite de Área 2, auditor y puente real 2→3 en success; la suite de Área 3 falló de forma externa. Evidencia y límites: `docs/DATA_24_ADVANCED_BOUNDARY_REGRESSIONS_97_VARIANTS.md`.

**Siguiente trabajo P0:** priorizar entrada auditable de originales propios: bytes/hash, formato, codificación, identidad de fuente, idioma/tag, derechos y procedencia; rechazar o dejar partial cualquier dato cuya extracción o revisión no pueda demostrarse. Los fixtures de QA no son datos de producto. G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30, corpus humano recibido = 0, interpretación BLOQUEADA.

## DATA-25 — auditoría tipográfica de muestras propias (0.12.73)

Se incorpora un observador explícito de signos y un auditor reproducible de 582 borradores distribuidos en 97 tags: 180 muestras base, 372 regionales compatibles y 30 Hant independientes. El auditor valida los 30 manifiestos vigentes, UTF-8, bytes, SHA-256, JSONL, codePoints, seis tipos por tag, identidad y procedencia; emite métricas sin contenido literal.

CI #46711320115: build Área 2 success, **909/909** pruebas, auditor 30/97 success, suite Área 3 1259/1259 e integración real 2→3 15/15. Ficha: `docs/DATA_25_OWN_PUNCTUATION_DRAFT_AUDIT_30_97.md`.

**P0 continúa:** estas muestras son originales AI-assisted, no corpus humano ni empírico; las 62 regionales comparten texto base y no demuestran dialecto. Revisión nativa y derechos pendientes. No añadir a manifests. G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30, corpus humano = 0, interpretación BLOQUEADA.

Siguiente prioridad: construir verificaciones homólogas para originales literarios/dialogales nuevos sin atribuir procedencia ni titularidad no demostrables; registrar cada fuente con bytes, formato, hash, idioma/tag, permiso y revisión independiente.

## DATA-26 — staging anterior a la ingesta firmada (paquete 0.12.74)

Se implementó una preparación privada para 30 idiomas/97 tags y dos familias independientes. El total es **194 slots vacíos**. El preflight verifica UTF-8, bytes, SHA-256, ruta y esquema, y llama al importador de corpus real para medir estructura por tag, sin incluir textos en el informe.

CI #46714559310: Área 2/3 builds success; Área 2 918/918; auditor success; Área 3 1275/1275; integración 2→3 15/15. CI cruzada #46714559329: builds 1/2/3 success, Área 2 918/918, Área 3 1275/1275, puente 21/21; los únicos fallos fueron tests 320/1002/1004 de Área 1.

**Siguiente paso P0:** recibir originales internos reales por tag/familia, completar sus referencias de autoría/derechos/privacidad, pasar revisión humana independiente y hacer que Área 1 los registre en sus manifiestos. Después ejecutar la ingesta firmada Ed25519 en Área 2. Mantener vacíos los slots que no tengan originales. No crear manuscritos de IA para aparentar datos humanos. No abrir G-DATA-30/G-EXTRACT-30 ni interpretación por plantillas/fixtures.

## DATA-27 — unicidad de fuente entre los 97 tags (0.12.75)

Se añade al preflight DATA-26 una comprobación global para que el mismo `sourceId` o el mismo texto exacto no se reutilice entre tags BCP 47. Si existe un conflicto, se bloquean todos los slots que lo contienen, y el informe v0.2.0 expone solo contadores. Esto impide acreditar una variante adicional por copiar el contenido/identidad de otra.

Pruebas: dos casos negativos nuevos (ID de fuente duplicado con textos distintos; texto idéntico con IDs diferentes). CI #46717402787: Área 2 920/920; auditor success; Área 3 1294/1294; integración 2→3 15/15. CI cruzada #46717402704: builds 1/2/3 success, Área 2 920/920, Área 3 1294/1294, integración 1→2→3 21/21; Área 1 falla en tests 320/870/1009/1011 (externos).

Límite: no detecta paráfrasis ni traducción encubierta; no autentica titularidad, autoría o competencia. La siguiente etapa sigue siendo recibir originales internos independientes por variante y completar revisión/firma, no generar más fixtures. G-DATA-30/G-EXTRACT-30 siguen cerradas.
## DATA-28 — control de resourceId entre variantes (paquete 0.12.76)

Se completa el tercer control transversal de identidad en el preflight privado: `resourceId` no vacío y único entre tags BCP 47. La reutilización bloquea todos los slots implicados; el informe v0.3.0 expone contadores, no IDs ni texto. Se añaden regresiones para resourceId repetido con sourceIds/textos diferentes y para resourceId vacío. DATA-27 mantiene los controles paralelos de sourceId y SHA-256 literal.

La inspección de solo lectura de los 30 manifiestos confirma 90 recursos declarados (3 por paquete, 30 × lexicon core/expanded/orthography-unicode), todos con revisión pending y variantTags del idioma base. No se modificó Área 1 ni se acreditó cobertura regional independiente. No apareció una familia nueva.

CI de DATA-28 pendiente de verificación: no se marcan typecheck/build/tests como aprobados sin ejecución del HEAD actualizado.

**Siguiente P0:** conseguir originales internos por cada uno de los 97 tags y las familias literaria/dialogal; completar procedencia, derechos y privacidad, revisión humana independiente, registro autorizado en Área 1 e ingesta Ed25519 de Área 2. Los slots sin original permanecen not-received. G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano recibido 0, interpretación BLOQUEADA. No sustituir adquisición empírica con fixtures ni muestras IA.
## DATA-29 — registrar la identidad antes de validar el payload (paquete 0.12.77)

Corregir DATA-28 para que cada resourceId parseable/no vacío se incorpore al mapa de colisiones inmediatamente después de leer resource.json, antes de validar JSONL, bytes/hash o llamar al importador. Un recurso con SHA-256 incorrecto no debe desaparecer del control transversal y permitir que otra variante con el mismo ID quede pendiente de revisión.

Prueba: primer slot con hash incorrecto y segundo tag con mismo resourceId, pero sourceId/texto distintos y hash correcto; ambos slots deben acabar blocked, el contador de grupo debe ser uno y el reporte no debe divulgar identidad ni contenido. El importador mantiene validación obligatoria de byteLength y SHA-256 exactos. Ficha: docs/DATA_29_RESOURCE_ID_CLAIM_BEFORE_VALIDATION.md.

CI del HEAD DATA-29 pendiente; no se atribuyen aprobaciones no consultadas. Sin cambio de adquisición empírica: G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA.
## DATA-30 — unicidad de resourceId entre slots y familias (paquete 0.12.78)

Se cierra un caso no cubierto por DATA-28/29: un mismo resourceId no puede compartirse entre los slots literary-corpus y dialogue-corpus del mismo tag BCP 47. La comparación de resourceId usa el total de slots distintos, no solo tags distintos. Los casos entre variantes regionales/idiomas también permanecen bloqueados. sourceId y texto literal conservan el alcance DATA-27 (entre tags).

El informe pasa a 0.4.0: duplicateResourceIdGroupCount y duplicateResourceIdCount son los campos canónicos; los campos crossVariantDuplicateResource* se mantienen como alias de compatibilidad, ahora con alcance por slots. Prueba con resourceId compartido por literatura/diálogo, pero sourceId y texto distintos; exige bloquear ambos slots y coherencia del resumen por idioma. Ficha: docs/DATA_30_RESOURCE_ID_UNIQUENESS_ACROSS_FAMILIES.md.

CI de DATA-30 pendiente de verificación. No declarar validación sin ejecución real. Sin cambio empírico: G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA.
### DATA-30.1 — declaraciones de resourceId con payload vacío (paquete 0.12.79)

El preflight ahora inspecciona resource.json cuando documents.jsonl está vacío. Sin resource.json, mantiene not-received para las plantillas sin datos. Con un resource.json parseable y un resourceId no vacío, bloquea el slot porque falta payload y registra la identidad para que no pueda reutilizarse en otra variante/familia. Un ID ausente o inválido bloquea el slot, sin inferir identidad por nombre o contenido.

Informe 0.5.0. Regresión: resourceId declarado en slot vacío más mismo ID en otro slot con payload válido; ambos blocked y reporte sin IDs ni textos. El staging totalmente vacío debe seguir informando 194 not-received. Ficha: docs/DATA_30_RESOURCE_ID_UNIQUENESS_ACROSS_FAMILIES.md.

CI del HEAD 0.12.79 pendiente de consulta; no atribuir resultados no observados. Sin corpus nuevo, G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA.
### DATA-30.2 — estado global blocked cuando hay declaración sin payload (paquete 0.12.80)

El estado global ya distingue:
- empty / CLI 3: ningún documento ni declaración de recurso en los slots;
- blocked / CLI 2: ningún documento recibido, pero al menos un slot declara resource.json y queda bloqueado por ausencia de documents.jsonl;
- partial: hay documentos en algunos slots y bloqueos/faltantes en otros.

Prueba: un resource.json declarado con JSONL vacío y ningún otro payload debe ser blocked, con 1 slot bloqueado y 193 not-received. El staging totalmente vacío continúa siendo empty con 194 not-received. Informe 0.6.0; paquete 0.12.80. Ficha: docs/DATA_30_RESOURCE_ID_UNIQUENESS_ACROSS_FAMILIES.md.

CI de esta versión pendiente de consultar. Sin nueva adquisición real; G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA.
## DATA-31 — inspeccionar resource.json cuando no existe documents.jsonl (paquete 0.12.81)

El preflight debe diferenciar documents.jsonl ausente con resource.json ausente (not-received) de documents.jsonl ausente con resource.json que declara un ID (blocked). El segundo caso incorpora el resourceId a la unicidad global y bloquea cualquier slot que lo reutilice. No confundir resource.template.json con una declaración.

Se centraliza la lectura de la declaración de recurso en el preflight. Pruebas: ID declarado sin JSONL con una segunda variante que reusa ese ID; ausencia de ambos archivos sin marcar error. Informe 0.7.0. Ficha: docs/DATA_31_MISSING_JSONL_RESOURCE_DECLARATION.md.

CI del HEAD DATA-31 pendiente de consulta. Sin corpus real nuevo; G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA.
## DATA-32 — registrar sourceId/texto antes de importar (paquete 0.12.83)

El preflight no puede esperar a que el importador devuelva ingestion.documents para comparar sourceId y texto exacto entre tags. Debe extraer reclamos mínimos de filas JSONL parseables con sourceId/texto válidos antes de validar hash, metadata completa o llamar al importador. Un payload fallido no puede ocultar una fuente/texto repetidos que después se presenten en otra variante.

El escaneo usa sha256Utf8 del proyecto y guarda solo IDs/hashes en memoria; asigna los reclamos al slot recibido y no expone valores en los informes. Regresiones con primer payload hash incorrecto y con resource.json ausente, ambos con la misma sourceId/texto que un segundo tag. Los dos slots deben quedar blocked. Ficha: docs/DATA_32_PREIMPORT_SOURCE_TEXT_IDENTITY_CLAIMS.md.

No altera G-DATA/G-EXTRACT ni la puerta de interpretación. CI pendiente de verificación. Datos reales recibidos 0; siguiente paso productivo continúa siendo recibir originales propios y someterlos a revisión/firma.


## DATA-33 — puntuación conectada al observador de superficie (2026-12-02)

El paquete pasa a **0.12.84**; el agregado de superficie a **0.5.0**. Conectar `observeNarrativePunctuation` a `observeNarrativeSourceSurface` como salida `punctuation`. Añadir `maxPunctuationMarks` con propagación de estado parcial y primer offset UTF-16 pendiente. Corregir U+037E griego como interrogativo, sin alterar U+003B ASCII.

Pruebas agregadas: fixture por cada código declarado, exactitud de spans, regresión griega y presupuesto de marcas. Ejecutar typecheck/build/tests y CI del mismo commit antes de declarar validado. Las fixtures son técnicas/sintéticas, no gold ni corpus humano.

Continuación: conectar siguientes señales P0 al recorrido de adquisición, una por una; auditar su ejecución integrada y mantener RUNTIME-30 0/30, G-DATA-30 0/30, G-EXTRACT-30 0/30 integral hasta evidencia suficiente. Interpretación sigue BLOQUEADA.


## DATA-33 — CI final aprobada (2026-12-02)

El commit correctivo `2cceda1cda30b6702038cf02e08ebbf322677063` sincronizó la expectativa heredada `sourceSurfaceVersion = 0.5.0` en `tests/source-acquisition-gold-evaluation.test.mjs`. Workflow Área 2→3 #46780713665: **success**. Typecheck/build Área 2 y Área 3: success; suite Área 2: **936/936**, suite Área 3: **1411/1411**, auditoría QA sintético (30 códigos/97 variantes): success, integración real 2→3: **16/16**. Todas las suites indicadas finalizaron con 0 fallos. Evidencia: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46780713665

Los fixtures son sintéticos y no acreditan corpus humano, revisión nativa ni cobertura empírica. Las puertas no cambian: RUNTIME-30 0/30 aceptados, G-DATA-30 0/30, G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA. Próximo trabajo: nuevas señales de adquisición conectadas y medibles, sin empezar interpretación.


## DATA-34 — contabilizar puntuación desde extracción hasta dataset y evaluación (2026-12-01)

Se corrige una omisión de trazabilidad: DATA-33 ya recuperaba signos en el observador de superficie, pero el lote de adquisición, el recibo JSONL por documento y el evaluador gold no enumeraban esa familia. La puntuación se detectaba, pero se perdía como contador/familia en el dataset entregable.

**Implementación:**
- `SourceAcquisitionFamily` incorpora `punctuation-mark`; el evaluador gold añade predicciones por rol tipográfico y span UTF-16 exacto.
- `observeSourceAcquisitionBatch` pasa a 0.2.0, incluye el recuento de marcas en cada recibo y en métricas por variante, y acepta `maxPunctuationMarks`.
- `ingestSourceCorpusJsonlResource` pasa a 0.2.0, añade la familia al recuento agregado y por documento, y acepta `maxPunctuationMarksPerDocument`.
- `evaluateSourceAcquisitionGold` pasa a 0.3.0, compara marca/rol/span exactos y acepta `maxPunctuationMarks`.
- El paquete pasa a **0.12.85**.

**Reglas de parcialidad:** si se agota el presupuesto, la familia aparece en `partialFamilies`, la extracción del documento queda parcial y la métrica gold no se etiqueta como completa. Los recibos siguen sin incluir textos ni excerpts del manuscrito. La procedencia, bytes, hashes y atestaciones Ed25519 conservan el contrato existente.

**Pruebas añadidas:** recuentos en lote y por variante; agotamiento e invalidación del presupuesto del lote; coincidencia gold exacta de roles/spans; parcialidad de métrica gold; recuentos JSONL por documento/variante; parcialidad e invalidación del presupuesto JSONL. Son fixtures técnicas sintéticas y no corpus humano, gold lingüístico adjudicado ni revisión nativa.

**Validación:** implementación y pruebas añadidas; ejecución CI de este commit pendiente. No declarar build/typecheck/suite aprobados hasta consultar el workflow del HEAD exacto.

**Puertas sin cambio:** RUNTIME-30 **0/30** aceptados; G-DATA-30 **0/30**; G-EXTRACT-30 integral **0/30**; corpus humano literario/dialogal recibido **0**; interpretación **BLOQUEADA**. Esta integración no crea textos, no autentica autores/revisores y no transforma muestras sintéticas en evidencia empírica.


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


## DATA-35 — siguiente paso ejecutable de recepción regional (paquete 0.12.86)


## DATA-35 — ingesta de candidatos léxicos regionales no registrados (2026-12-02)

Se añade `source-regional-lexical-draft-ingestion.ts` y se conecta a `scanArea1Packages` en `scripts/ingest-own-language-data.mjs`. El flujo local lee `1/data/own-language-packs/drafts/own-regional-lexical-variation-67-v0.1.0.jsonl`, deriva los 67 tags esperados de los 30 manifiestos y valida bytes exactos, SHA-256, UTF-8, JSONL, esquema, unicidad, alias nb/nn → no, script ISO 15924 y dirección. La salida pública del CLI está sanitizada y no contiene lemas ni ejemplos.

**Corte inspeccionado del lote real de Área 1:** 67 tags presentes / 30 códigos base representados; 65 candidatos con metadata de escritura/dirección utilizable; 2 filas bloqueadas (`nb-NO`, `nn-NO`) porque omiten `languageName` y contienen `scriptCodes: [null]`. El importador conserva las dos razones (`missing-or-invalid-language-name`, `invalid-script-codes`) sin inventar metadata ni reescribir la fuente. Estado esperado: `partial-unregistered-draft`.

Todos los registros siguen siendo borradores asistidos por IA: revisión nativa/regional, derechos y privacidad pendientes; no gold ni corpus empírico. El importador no modifica `manifest.resources`, mantiene `packageIntegration: false` y `gateEffect: none`. No se incrementa DATA-30, G-DATA-30, G-EXTRACT-30 ni RUNTIME-30.

Pruebas incorporadas: 8 pruebas del contrato regional y una integración del CLI sobre staging actual; además se comprueba `not-present` cuando el archivo regional falta. **CI del commit que incorpora DATA-35: pendiente de ejecución.**


## DATA-35 — validación y siguiente bloque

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


## DATA-36 — siguiente ampliación de adquisición numérica (2026-12-01)

Se amplía el productor numérico de fuente a 0.2.0. Además de ocho bloques decimales explícitos, recupera secuencias literales de numerales ideográficos en zh/ja. Los resultados separan dígitos decimales de símbolos ideográficos y preservan offsets UTF-16 y omisiones. Los campos antiguos se mantienen como aliases; no hay conversión de valores ni interpretación.

Cinco regresiones nuevas cubren chino, japonés, escrituras financieras, límites, offsets y no extrapolación a ko. El módulo aislado pasó typecheck y 15/15 pruebas con Node 22.16.0; falta ejecutar el paquete completo y CI. El paquete avanza a 0.12.87.

**Siguiente tarea P0:** ampliar la adquisición literal de señales para las escrituras y variantes restantes con reglas explícitas, pruebas individualizadas y salida conectada al observador integrado. Medir familias por idioma sin convertir los fixtures en corpus; no abrir interpretación.


## DATA-37 — conectores ortográficos japoneses y marcadores tailandeses (paquete 0.12.88)

- [x] Conservar U+30FB `・` dentro de secuencias contiguas japonesas como un span ortográfico no resuelto; no inferir identidad ni significado.
- [x] Adjuntar U+0E46 `ๆ` y U+0E2F `ฯ` al tramo tailandés precedente, sea candidato léxico provisional o tramo no resuelto.
- [x] Añadir regresiones por idioma y una prueba desde la salida integrada de `observeNarrativeSourceSurface`.
- [x] Ejecutar typecheck/build de Carpeta 2 y suite completa en CI: typecheck/build success; **959/959 pruebas aprobadas, 0 fallidas**; auditoría QA sintética 30 idiomas / 97 variantes success. Workflow 46798960228. Carpeta 3 falla en su propio typecheck y bloquea integración 2→3; no se modificó.
- [ ] Continuar con la siguiente señal superficial por idioma/variante que fragmente spans del texto fuente.

**Puertas sin cambio:** RUNTIME-30 0/30; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; interpretación BLOQUEADA.


### Evidencia de validación DATA-37

- Commit de código y pruebas incluido en snapshot validado: `d4a99aa400d8609d8577915706bbdb499ed23db3`.
- Carpeta 2: typecheck/build success; `npm test` **959/959, 0 fallidas**; auditoría sintética 30 idiomas / 97 variantes success.
- Carpeta 3: falla su typecheck en archivos propios de `3/src/`; sin tocar esa carpeta, la integración 2→3 queda bloqueada en este workflow.
- RUNTIME-30, G-DATA-30 y G-EXTRACT-30 permanecen en 0/30; la auditoría sintética no cambia puertas ni acredita corpus humano/gold.
- [Ejecución GitHub Actions 46798960228](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46798960228).


## DATA-38 — controles Unicode invisibles en spans de origen (0.12.89)

- [x] Excluir ZWNJ, ZWJ, LRM/RLM, controles bidi, WORD JOINER, isolates y BOM de la clasificación genérica de puntuación.
- [x] Mantener ZERO WIDTH SPACE U+200B como separador literal y trazable por UTF-16.
- [x] Añadir regresiones de persa, urdu, árabe, hebreo y tailandés sobre la ruta integrada/directa.
- [x] CI en HEAD `03d58ca1b59205966641515b9800e12b64e79ff2`: typecheck/build Carpeta 2 success; suite **962/962**, 0 fallidas; auditoría sintética 30 idiomas / 97 variantes success. Workflow global falla solo por Carpeta 3; ver run 46800881786.
- [ ] Continuar con controles y signos específicos de las escrituras restantes sin convertir observaciones en interpretación.

Los controles se preservan como datos del manuscrito; no se eliminan ni se normalizan. Los fixtures solo verifican límites y offsets, no calidad léxica ni corpus empírico.


### Evidencia CI DATA-38

- Carpeta 2 typecheck/build: success.
- Carpeta 2 unit suite: **962/962**, 0 fallidas; las tres pruebas nuevas pasaron como 922–924.
- Auditoría de borradores técnicos: success, 30 idiomas / 97 variantes; sigue siendo sintética, no corpus humano/gold.
- Carpeta 3 typecheck falla en archivos propios de `3/src/`; integración 2→3 bloqueada, sin cambios en esa carpeta.
- [GitHub Actions 46800881786](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46800881786).


## DATA-39 — marcas japonesas de repetición en adquisición (paquete 0.12.90)

- [x] Conservar U+3005, U+303B y U+3031–U+3035 dentro del tramo japonés precedente.
- [x] Adjuntar las marcas hiragana/katakana U+309D–U+309E y U+30FD–U+30FE al candidato precedente.
- [x] Añadir regresiones directas e integración de `observeNarrativeSourceSurface`.
- [x] CI del snapshot `5ff3df57eaed50e66e69e1bc83ddce322503f912`: typecheck/build de Carpeta 2 success; suite **964/964, 0 fallidas**; auditoría sintética 30 idiomas / 97 variantes success. Workflow global falla en Carpeta 3; run 46801494731.
- [ ] Continuar la siguiente brecha funcional específica de escritura que fragmente spans de origen.

Los signos repetidos no se expanden ni interpretan; el código solo preserva spans literales. Las pruebas técnicas no son corpus ni gold.


### Evidencia CI DATA-39

- Carpeta 2 typecheck/build: success.
- Suite Carpeta 2: **964/964**, cero fallos; las dos pruebas japonesas nuevas pasaron.
- Auditoría técnica sintética: 30 idiomas / 97 variantes, success; no constituye corpus humano/gold.
- Carpeta 3 falla en su propio typecheck y bloquea su suite/integración; no se modificó.
- [Workflow 46801494731](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46801494731).

## DATA-42 — eojeol coreanos como señal propia de adquisición (paquete 0.12.94)

- [x] Hacer que la estrategia de perfil `space-delimited-orthographic-unit` produzca el tipo explícito `eojeol-candidate`.
- [x] Publicar `eojeolCandidates` y `counts.eojeolCandidates` sin romper la lista general de candidatos.
- [x] Conectar la familia a batch, ingesta JSONL, recibos por variante y evaluación gold de spans exactos.
- [x] Propagar agotamiento de presupuesto como parcialidad para `eojeol-candidate`.
- [x] Añadir pruebas directas, integradas, de lote, JSONL y gold; todas con fixtures técnicos propios.
- [ ] Obtener CI del commit final y corregir cualquier fallo real antes de declarar validación técnica.

**Alcance:** mejora un productor de señal de uno de los 30 idiomas; no equivale a soporte integral de coreano ni 30/30. No se agregan datos humanos nuevos, ni cambia RUNTIME-30 0/30, G-DATA-30 0/30 o G-EXTRACT-30 integral 0/30. La interpretación permanece BLOQUEADA.

## DATA-42 — actualización del auditor de probes coreanos

La suite ejecutada después de DATA-42 reportó dos fallos en pruebas que reutilizan `audit-assistant-generated-corpus.mjs`: el probe coreano aún exigía `orthographic-token-candidate`. Se actualiza el control para exigir simultáneamente los dos spans esperados y su clase específica `eojeol-candidate`, incluida la lista dedicada `eojeolCandidates`. No se rebaja la comprobación ni se convierte el paquete AI-assisted en corpus humano o gold.

## Prioridad P0 siguiente — pasar de paquetes base a corpus narrativo verificable

- [x] Confirmar por CI los paquetes originales presentes en 30/30 idiomas: 60 recursos léxicos, 1.440 entradas, 30 recursos ortográficos y 180 muestras.
- [x] Ejecutar la ingesta de recursos originales en Área 2 y registrar su estado real.
- [ ] Revisar los 60 recursos léxicos y 30 recursos ortográficos pendientes; no marcarlos aprobados sin revisión y evidencia.
- [ ] Registrar y auditar las 960 entradas léxicas en borrador sin convertirlas en recursos aprobados automáticamente.
- [ ] Adquirir documentos narrativos propios para las 30 lenguas y variantes objetivo, con origen, titular, derechos, privacidad y revisión nativa verificables.
- [ ] Demostrar recepción y extracción de documentos reales por idioma mediante recibos de ingesta y spans de origen.
- [ ] Solo después de demostrar adquisición y revisión, preparar gold humano; mantener interpretación bloqueada hasta cerrar esa etapa.

**Línea base CI DATA-43:** 30/30 paquetes base presentes; corpus narrativo 0 documentos / 0 recursos. Los 291 drafts AI-assisted son QA no humano y no sustituyen datos narrativos revisados.

## DATA-44 — siguiente incremento de verificación de adquisición

- [x] Separar el conteo eojeol del total genérico en la auditoría de 291 textos QA.
- [x] Exponer el conteo por 30 idiomas, 97 variantes y total; comprobar cero en las 94 variantes no coreanas.
- [x] Verificar seis candidatos en las tres sondas coreanas (dos por variante).
- [x] Ejecutar CI: Carpeta 2 979/979 tests y auditoría QA aprobados.
- [ ] Continuar el intake de documentos narrativos originales de las 30 lenguas, con procedencia y revisión verificables.

**Límite:** DATA-44 mide un extractor sobre datos AI-assisted de QA. No es corpus humano/empírico ni gold. La ingesta productiva permanece en 0 documentos.

## DATA-45 — autonomía operativa del intake de originales en Área 2

- [x] Crear un catálogo local de alcance de 30 idiomas y 97 variantes, sin contenido narrativo ni terceros.
- [x] Hacer que la preparación del staging use el catálogo local por defecto.
- [x] Hacer que el preflight use el catálogo local y no dependa de Área 1.
- [x] Mantener `--area1-root` solo como compatibilidad con workspaces anteriores.
- [x] Añadir prueba de 194 slots en staging y del informe vacío sin Área 1.
- [ ] Validar typecheck/build/suite completa en CI.

**Límite:** este cambio independiza la recepción y extracción operativa; no inventa documentos ni certifica autoría/revisión.

## DATA-64 — segunda narración corta por cada tag (2026-12-02)

- [x] Componer 97 relatos cortos originales e independientes, uno por tag (30 base + 67 regionales), sin semilla compartida ni traducción de una pieza común.
- [x] Incorporar los 97 registros en un shard JSONL independiente, conservando intacto el corpus anterior.
- [x] Ampliar el contrato del corpus a siete documentos por tag: 679 total (210 base + 469 regionales).
- [x] Hacer que el preparador lea ambos shards, exija `shortProseStructure` para 97/97 tags y procese cada registro mediante `acquireSourceText`.
- [x] Añadir pruebas de cobertura, unicidad, clasificación y procedencia.
- [x] Actualizar índice, instrucciones, catálogo de datos y documentación de prioridad.
- [x] Confirmar typecheck/build de Área 2, suite, auditoría QA y métricas de adquisición: CI #46835260976, 1.024/1.024 tests; 679/679 completos, 0 parciales, 173.579 unidades, 0 mismatches de escritura/dirección.

**Siguiente tarea:** crear una segunda descripción original por cada uno de los 97 tags y medir su extracción, manteniendo los textos base y regionales independientes. La interpretación permanece bloqueada.

## DATA-65 — segunda descripción para cada tag (2026-12-02)

- [x] Componer 97 descripciones originales independientes, una por tag (30 base + 67 regionales), sin semilla común ni traducción.
- [x] Añadir el tercer shard JSONL con IDs y source IDs únicos.
- [x] Actualizar el corpus a ocho documentos por tag: 776 total (240 base + 536 regionales).
- [x] Conectar el tercer shard al preparador y exigir dos descripciones en 97/97 tags.
- [x] Añadir el recibo de métricas descriptionStructure (194, dos por tag).
- [x] Ampliar la suite con cobertura, unicidad, procedencia y adquisición integrada.
- [x] Documentar la distribución por idioma y la procedencia de los textos.
- [x] Confirmar typecheck/build de Área 2, suite y auditoría QA: run #46836175508, 1.025/1.025 pruebas pass; 776/776 escritos completos, 0 parciales, 188.640 unidades, 0 discrepancias de escritura/dirección, dos descripciones en 97/97 tags.

**Siguiente tarea:** crear una segunda carta original e independiente para los 97 tags y procesarla. La interpretación permanece bloqueada.

## DATA-66 — segunda carta por cada tag (2026-12-02)

- [x] Componer 97 cartas originales independientes, una por tag (30 base + 67 regionales), sin reutilizar una plantilla de contenido ni traducir una carta común.
- [x] Añadir el cuarto shard JSONL con IDs y source IDs únicos.
- [x] Actualizar el corpus a nueve documentos por tag: 873 total (270 base + 603 regionales).
- [x] Conectar el cuarto shard al preparador y exigir dos cartas en 97/97 tags.
- [x] Añadir `letterStructure` para medir 194 cartas y dos por tag.
- [x] Ampliar las pruebas para cobertura, unicidad, procedencia y adquisición integrada.
- [x] Actualizar manifiesto, versión del paquete e instrucciones.
- [x] Confirmar typecheck/build de Área 2, suite y auditoría QA: run #46837540784, 1.026/1.026 pruebas pass; 873/873 completos, 0 parciales, 201.338 unidades y 0 mismatches de escritura/dirección.

**Siguiente tarea:** crear un tercer diálogo original e independiente en cada uno de los 97 tags y procesarlo. La interpretación permanece bloqueada.

## DATA-67 — tercer diálogo por cada tag (2026-12-02)

- [x] Componer 97 escenas dialogales originales, una por tag (30 base + 67 regionales), con cuatro intervenciones por muestra.
- [x] Añadir el quinto shard JSONL con IDs y source IDs únicos.
- [x] Actualizar el contrato del corpus a diez documentos por tag: 970 total (300 base + 670 regionales).
- [x] Conectar el shard DATA-67 al preparador y reconocer sus dos géneros dialogales.
- [x] Añadir `dialogueStructure` para medir 291 diálogos, tres por tag.
- [x] Ampliar la suite para cobertura, cuatro intervenciones, unicidad y procedencia.
- [x] Actualizar manifiesto, versión, matriz y documentación operativa.
- [ ] Confirmar typecheck/build, suite, auditoría QA y métricas de adquisición DATA-67 por GitHub Actions.

**Siguiente tarea tras CI:** crear una tercera narración corta original para cada uno de los 97 tags y procesarla. No iniciar interpretación.


## DATA-101 — ampliación CJK y herramienta de minería reproducible (2026-12-03)

1. **Datos:** nueve escritos nuevos, tres por idioma en `zh`, `ja`, `th`; tres párrafos y al menos 300 puntos de código; redacción directa y sin semilla traducida.
2. **Preparación:** `npm run prepare:cjk-residual-supplement` valida catálogo, IDs/textos, procedencia, deduplicación exacta contra DATA-30 y DATA-92–DATA-100, y ejecuta `acquireSourceText` en los nueve documentos.
3. **Minería paralela:** `npm run mine:cjk-residual-candidates` escanea corpus propio y suplementos DATA-92–DATA-101, recoge secuencias de 2–5 grafemas desde tramos no resueltos, separa train/holdout por SHA-256 de documentId y solo propone unidades que aparecen en documentos independientes de ambas particiones. Nunca inserta vocabulario automáticamente.
4. **CI:** workflow Área 2→3 incorpora pasos explícitos de preparación DATA-101 y minería CJK antes de la suite de Área 2. Resultado pendiente de la ejecución activada por este commit; registrar aquí números y métricas solamente cuando GitHub confirme success.
5. **Continuidad:** revisar los candidatos por idioma y añadir solo entradas completas que tengan evidencia contextual suficiente; después volver a ejecutar la medición sobre train y holdout. No forzar segmentación ni interpretar narrativa mientras siga bloqueada la fase de adquisición.


## DATA-102 — ampliar cobertura regional CJK (2026-12-03)

**Datos incorporados:** 10 textos regionales, uno por cada tag `zh-Hans`, `zh-Hant`, `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-CN`, `zh-TW`, `zh-HK`, `ja-JP` y `th-TH`. Todos tienen tres párrafos, más de 300 puntos de código y procedencia original asistida por IA.

**Preparación:** `npm run prepare:cjk-regional-supplement` valida cada tag contra el catálogo 30/97, deduplicación frente a DATA-30 y DATA-92–DATA-101 y ejecución real de `acquireSourceText` por documento. La ejecución integrada de CI está en curso; hasta que termine, no declarar 10/10 adquiridos.

**Continuidad:** ampliar escritos propios de los 30 idiomas y cerrar los restantes tags regionales. Mantener revisión independiente de los residuos CJK; no autoañadir fragmentos al léxico. No elevar los gates ni comenzar interpretación.


## DATA-101 / DATA-102 — CI y métricas CJK (2026-12-03)

- [Área 2→3 run 47042589219](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47042589219): success; Área 2 **1.100/1.100**, Área 3 **2.303/2.303**, integración **16/16**, auditoría QA success.
- DATA-101: 9/9 escritos CJK completos, 0 parciales; 6.299 puntos de código, 5.548 grafemas, 1.742 unidades.
- DATA-102: 10/10 variantes completas, 0 parciales; 4.892 puntos de código, 4.632 grafemas, 1.411 unidades; deduplicación contra 2.755 documentos anteriores.
- Minería documental sobre 386 escritos: zh 264 (219/45 train/holdout), ja 61 (53/8), th 61 (42/19). Candidatos elegibles: zh 3, ja 9, th 78. No autoañadir vocabulario; revisar los tailandeses por fragmentos.
- Informe consolidado: `reports/data101-data102-cjk-acquisition-ci.json`. No cambian gates ni se inicia interpretación.

**Siguiente:** revisión manual de las 3 propuestas zh y 9 ja; inspección de residuos y segmentación th; producir nuevos escritos donde exista evidencia de cobertura insuficiente; continuar las variantes regionales que faltan.


---

## DATA-118 — cobertura auditable de PleIAs Common Corpus

- Auditar el recibo privado del importador Common Corpus por documento, idioma, tag y licencia; rechazar discrepancias de conteos y datos fuera del workspace privado.
- Medir cobertura combinada de Tatoeba, Common Voice y Common Corpus para los 30 idiomas base y 97 tags exactos; no inferir tags regionales desde fallback base.
- Ejecutar una preparación real únicamente cuando exista un subconjunto JSONL licenciado en `2/.private-training-corpus/`; no descargar el dataset completo ni versionar el texto.
- El auditor en CI valida fixtures de recibo; la cobertura no se cuenta como adquirida hasta que se presente un recibo real local verificable.
- No altera DATA-30, G-DATA-30/G-EXTRACT-30 ni habilita interpretación o runtime.


### DATA-118 — estado técnico confirmado (3 de diciembre de 2026)

La auditoría de recibos privados está implementada y CI pasó: Área 2 1.149/1.149; integración 2→3 16/16; transversal 23/23. Se validan subtotal por idioma/tag/licencia, atribución CC-BY/ODC, paths dentro de .private-training-corpus y mapping del catálogo (nb/nn → no). **Pendiente distinto:** ejecutar una importación real de un subconjunto JSONL con licencias por documento y aportar su recibo privado. No se descargó ni importó Common Corpus en esta entrega. DATA-30/gates/interpretación no cambian.


## Integración de fuentes externas licenciadas — 2026-12-05

- [x] Centralizar LitBank CC BY 4.0 y fijar procedencia/atribución en manifiesto.
- [x] Auditar tamaño UTF-8 y Git blob SHA de los cinco archivos; CI #47452257085 SUCCESS.
- [x] Ejecutar DATA-163: obras PD/CC0 privadas para ta/es/en/fr/pt/it, con limpieza del runner.
- [x] Ejecutar DATA-176: edición sueca CC0 privada, con auditoría.
- [ ] Añadir etiquetas gold/formatos comparables para narrativas completas en los idiomas disponibles.
- [ ] Revisar jurídicamente los estados de derechos declarados por recurso; no presentar metadatos declarados como certificación independiente.
- [ ] Expandir fuentes a los idiomas restantes sin reutilizar material sin permiso explícito.


## StorySparkQA — comprensión contextual y conocimiento externo

- [x] Incorporar muestra MIT de *The Tale of Peter Rabbit* y conservar LICENSE/atribución.
- [x] Revisar obra original en Brasil/EE. UU. por autor, fecha de publicación, vida del autor y art. 41 brasileño.
- [x] Auditar 19 QA, 9 secciones, 19 conceptos, 5 relaciones y hashes; CI #47454435655 SUCCESS.
- [x] Integrar el archivo de muestra con el adaptador/scorer de Área 3.
- [ ] Revisar independientemente las 19 anotaciones antes de llamarlas gold interno.
- [ ] Conectar predicciones reales de COMPRENSIÓN-30 y registrar EM, token-F1, evidencia de historia y coincidencia del triple de conocimiento.
- [ ] Ampliar a más cuentos solo con revisión individual de derechos y procedencia.
