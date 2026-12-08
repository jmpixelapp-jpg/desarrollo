> **PRECEDENCIA VIGENTE — 2026-12-06:** índice y bitácora de RUNTIME-30. Las entradas fechadas que describen guards «reference-only», fuentes excluidas o workflows omitidos son snapshots históricos o límites específicos de pipelines. La autorización transversal de datos externos para las áreas 1/2/3 está en [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md); la allowlist de 30 fuentes restringe los pipelines específicos de entrenamiento de RUNTIME-30, no las demás áreas.

> **ACTUALIZACIÓN DE FUENTES — 2026-12-07:** la allowlist de RUNTIME-30 contiene 144 entradas, incluidas 10 obras Project Gutenberg. Las obras portuguesa #74475, rumana #62916 y noruega #12844 fueron adquiridas/verificadas en CI #47950165848; aún no han entrado en entrenamiento. Detalles: [DATA-185](docs/DATA_185_PORTUGUESE_GUTENBERG_74475_INTAKE.md) y [DATA-187](docs/DATA_187_ROMANIAN_NORWEGIAN_GUTENBERG_INTAKE.md).

> **POLÍTICA VIGENTE — 2026-12-07:** RUNTIME-30 no requiere validación humana externa; la evaluación lingüística por IA, la revisión adversarial y las regresiones son obligatorias. Fuente de verdad: [RUNTIME30_AI_EVALUATION_POLICY.md](docs/RUNTIME30_AI_EVALUATION_POLICY.md). Los contadores humanos históricos 0/30 y 0/97 no son métricas de progreso de evaluación IA. La allowlist de esta rama contiene 144 fuentes CC0/dominio público individualmente registradas para entrenamiento estadístico y neuronal propio; las nuevas obras solo se cuentan como entrenadas después de una ejecución de entrenamiento que las consuma. Ver [autorización neuronal](docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md).

---

## 2026-12-05 — RUNTIME-30: sintaxis con evidencia morfológica y contexto discursivo acotado\n\n- Runtime documental: schema **1.14.0**, engine **0.6.41**. Sintaxis: schema **1.1.0**, engine **0.4.0**.\n- La sintaxis mantiene el lookup exacto y añade generalización opt-in de una anotación revisada a flexiones nuevas cuando coincide la secuencia de lemas/UPOS. Requiere tokenización y análisis morfológico completos, conserva offsets/dependencias y valida la puntuación antes de proyectar.\n- La salida de sintaxis conserva `morphologyAlternatives`, indicando lecturas compatibles e incompatibles; si una palabra conserva más de una lectura, la oración sigue `ambiguous`.\n- El significado contextual y la pragmática reciben un contexto formado por la oración objetivo y una oración vecina a cada lado dentro del mismo bloque. Se evita que pistas remotas de un párrafo largo inclinen una interpretación local.\n- CI focal [#47517467423](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47517467423): build/type-check PASS, **346/346 pruebas PASS**, **9/9 guardas de autorización/licencia PASS**.\n- La ejecución multiplataforma [#47517283262](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47517283262) se canceló por commits posteriores; Ubuntu y macOS completaron, pero Windows y el job de suite completa no cerraron. No se declara matriz 3/3.\n- La generalización sintáctica sigue limitada a lemas/UPOS idénticos y una estructura ya anotada; no es parsing abierto. Los recursos candidatos siguen sin activación salvo revisión válida.\n- Aceptación lingüística gold: **0/30 idiomas y 0/97 variantes**. Las regresiones son contratos técnicos con fixtures sintéticos, no validación humana.\n\n---\n## 2026-12-05 — Segundo entrenamiento real autorizado RUNTIME-30 completado

- Workflow [#47513452761](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47513452761): **success**. La adquisición, el entrenamiento estadístico, las pruebas de consumo por runtime y la etapa final de limpieza del runner terminaron correctamente.
- Cobertura procesada: **30/30 idiomas**, **150 registros** de las 30 fuentes exactas de la allowlist y **180.000 puntos de código muestreados** (máximo configurado: 6.000 por idioma).
- Perfil privado derivado: **6.898.255 bytes**, SHA-256 `ff5376301a0cfb1024ec106834b6d26a510579d2cfa62ee096b784fbf2eb5b42`; **30/30 idiomas** consumieron/verificaron el perfil mediante `processLanguageDocument`.
- Privacidad y tipo de entrenamiento en el informe: `rawTextPersisted=false`, `rawTextUploaded=false`, `neuralModelTrained=false`, `independentGoldValidation=false`. El workflow borró el directorio temporal que contenía textos, OCR y perfil. En Git queda únicamente la documentación agregada y el hash, no el corpus ni el perfil.
- Esto es un perfil estadístico privado de n-gramas de caracteres Unicode 1–3; no es modelo neuronal, parser morfológico/sintáctico, modelo semántico ni demostración de comprensión abierta.
- La CI focal del contrato semántico versionado [#47515713593](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47515713593): build/type-check PASS, **343/343 regresiones PASS**, 0 fallos; **9/9 controles de licencia/autorización PASS**.
- La suite completa de Área 1 [#47515713606](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47515713606) sigue en ejecución al registrar esta entrada; no se le atribuye resultado final aún.
- El contrato semántico/morfológico vigente: reconciliación schema **1.3.0**, engine **0.7.0**; runtime documental schema **1.14.0**, engine **0.6.41**.
- La aceptación independiente sigue en **0/30 idiomas y 0/97 variantes**. El entrenamiento y la CI no se cuentan como validación gold ni como evaluación por hablantes competentes.

---

## 2026-12-05 — RUNTIME-30: verificación ampliada y FEATS de extremo a extremo

- CI de regresiones completas [#47514456807](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47514456807): build/type-check PASS, **2.309/2.309 pruebas PASS**, 0 fallos; **9/9 controles de autorización/licencia PASS**. El workflow confirma que no invocó adquisición de corpus.
- Workflow Área 1 completo [#47514456778](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47514456778): build, suite completa + benchmark, auditoría de los **30 paquetes de idioma propios** y verificación de las muestras originales finalizaron en success. Node.js 26 pasó en **Ubuntu, macOS y Windows: 3/3**. Los pasos antiguos de Tatoeba, Common Voice y Universal Dependencies quedaron skipped; no descargaron ni entrenaron esas fuentes.
- Integración morfosintáctica pública ampliada: los tests ejercitan el paso de FEATS completos desde paquete morfológico verificado a `processLanguageDocument` y `grammaticalRelationProfiles`; la matriz de 30 idiomas comprueba `Number`, y el caso inglés comprueba además `Case`, `Gender`, `Animacy`, `Definite`, `Aspect`, `Mood`, `Person`, `Tense`, `VerbForm` y `Voice`. Los fixtures son propios/sintéticos, no gold ni validación de hablantes.
- Reconciliación y runtime siguen en schema/motor **1.2.0/0.6.0** y **1.12.0/0.6.39**. CI focal previa [#47514235720](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47514235720): **339/339** pruebas y **9/9** guardas PASS.
- Entrenamiento autorizado: el único resultado completo confirmado continúa siendo [#47502984183](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47502984183) (30/30 idiomas, 90 registros, 120.000 puntos muestreados, 30/30 perfiles consumidos por el runtime). La repetición ampliada [#47513452761](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47513452761) permanece en adquisición/entrenamiento, sin ejecutar aún la limpieza final; otra ejecución [#47514109548](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47514109548) está en cola. No se atribuye todavía un segundo entrenamiento terminado.
- Aceptación lingüística independiente: **0/30 idiomas y 0/97 variantes**.

---

## 2026-12-05 — RUNTIME-30: evidencia contextual, pragmática y morfosintáctica reforzada

- Reconciliación: schema **1.2.0**, engine **0.6.0**; runtime documental: schema **1.12.0**, engine **0.6.39**.
- Cada extremo de una dependencia preserva todas las lecturas morfológicas FEATS revisadas y el ledger comprueba que coincidan con la salida morfológica original. Una lectura, un rasgo o un span modificado/ausente no se acepta como evidencia íntegra.
- El ledger vuelve a calcular las decisiones de sentido y pragmáticas desde los spans citados, el score, el mínimo de pistas y el margen configurado. Comprueba límites de palabra Unicode y distancia máxima respecto de la expresión. Las puntuaciones no son probabilidades ni confianza calibrada.
- CI focalizada [#47514235720](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47514235720): build/type-check PASS, **339/339 pruebas PASS**, 0 fallos; controles de autorización/licencia **9/9 PASS**.
- Se añadieron pruebas de score alterado, distancia, pistas mínimas, empates y márgenes. Estas son regresiones del proyecto, no revisión humana ni gold.
- Entrenamiento autorizado: el resultado completo confirmado sigue siendo [#47502984183](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47502984183) (30/30 idiomas, 90 registros, 120.000 puntos de código y 30/30 perfiles consumidos por el runtime). La repetición ampliada [#47513452761](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47513452761) continúa en adquisición/entrenamiento y la limpieza del runner todavía no está completada; la siguiente ejecución [#47514109548](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47514109548) está en cola. No se contabiliza un segundo entrenamiento hasta que entrenamiento y limpieza acaben en success.
- Se mantiene exclusivamente la allowlist `OWNER-CC0-PD-TRAINING-2026-12-05`; los flujos históricos de Tatoeba, Common Voice y Universal Dependencies siguen bloqueados para adquisición/entrenamiento RUNTIME-30.
- Aceptación lingüística independiente: **0/30 idiomas y 0/97 variantes**. La CI y el perfil n-grama no incrementan ese contador.

---

## 2026-12-05 — RUNTIME-30: conservación integral de FEATS y diagnóstico de confusión del entrenamiento

- Relaciones morfosintácticas: schema **1.6.0**, motor **0.7.0**. Cada extremo de dependencia conserva todas las lecturas morfológicas FEATS revisadas en `morphologyAnalyses`, incluidos rasgos de verbos (Tense, Aspect, Mood, VerbForm, Voice) y rasgos nominales/específicos. La capa no interpreta esos rasgos como reglas universales: los cruces de compatibilidad se mantienen limitados a reglas conservadoras ya declaradas.
- Prueba ampliada de sujeto, predicado y objeto con Animacy, Case, Number, Definite, Tense, Aspect, Mood, VerbForm y Voice. CI focalizada [#47506235240](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47506235240): build/type-check PASS, **325/325 pruebas PASS**, 0 fallos; **9/9 controles de autorización/licencia PASS**.
- Trainer privado: informe 1.1.0 incorpora márgenes top-1, puntuación del idioma esperado y pares de confusión por idioma. Son puntuaciones de ranking, no probabilidades ni confianza calibrada. Cambios `2b97ce5c`, `f6884fad`, prueba `b23ee88d`, aserción de esquema `e5f3f0e` y política `d20c0ac2`.
- Entrenamiento ampliado hasta 6.000 puntos por idioma: workflow [#47506337643](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47506337643) está en cola con el alcance de disparadores ya restringido al entrenador/perfil y módulos de consumo. El workflow ya no vuelve a adquirir obras cuando solo cambian morfología, sintaxis, semántica o pragmática.
- La ejecución anterior #47505526021 seguía en adquisición/entrenamiento, sin limpieza final al último control. No se cuenta como segundo entrenamiento terminado. Primer entrenamiento confirmado #47502984183 continúa siendo el único resultado repetido completado: 30/30, 90 registros, 120.000 puntos, 30/30 runtime-consumidos.
- Aceptación independiente: **0/30 idiomas y 0/97 variantes**.

---

## Actualización RUNTIME-30 — 2026-12-05: diagnóstico estadístico del holdout

- El entrenador genera ahora un informe privado 1.1.0 con puntuación top-1, segundo perfil, margen top-1, puntuación del idioma esperado y pares idioma esperado → perfil top-1 confundido. Estos datos permiten orientar las siguientes mejoras de perfiles lingüísticos. No son probabilidades ni confianza calibrada.
- Implementación: commits `2b97ce5c6e26a01448aa5ff00f8913e0784a5fdf` y `f6884fad408084160deed6f5e1e7f1968c886db1`; prueba: `b23ee88d9c815ccdc87c1d6568318141e7bd4f25`; documentación: `d20c0ac2d78abc6ff9e75b9f7e4e11ccfdb7a867`.
- Las puntuaciones se calculan sobre el 25% final de la misma obra por idioma. Son diagnósticos internos y no gold independiente, revisión humana ni competencia semántica.
- CI del commit del entrenador `e5f3f0e33931a46a41e43f2d312d717af1133b47` sigue en curso en #47505927135; la ejecución de entrenamiento correspondiente #47505927141 está en cola. La ejecución anterior #47505526021 sigue en etapa de adquisición/entrenamiento y no ha completado limpieza, por lo que no se contabiliza como segunda ejecución terminada.
- La aceptación independiente sigue en **0/30 idiomas y 0/97 variantes**.

---

## Estado RUNTIME-30 — actualización 2026-12-05

- [CI focalizada #47505525988](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47505525988): 325/325 pruebas PASS, 9/9 guardas y build/type-check PASS.
- El validador de corpus usa cortes por oración/grafema y verificación de reconstrucción exacta; el reporte separa ocho componentes lingüísticos y mantiene desconocidos separados de ejecutados/no ejecutados.
- El workflow automático usa hasta 6.000 puntos de código por idioma (hasta 180.000/30; 75/25 train/holdout interno), cleanup privado y concurrencia sin cancelación por nuevos pushes. El flujo redundante quedó manual.
- Ejecución ampliada #47505584940 en cola; entrenamiento real previo #47502984183 confirmado 30/30. Intentos #47504934508 y #47505468264 cancelados antes de adquisición completa, limpieza correcta.
- Aceptación lingüística independiente: **0/30 y 0/97**.

---

## Estado de entrenamiento — actualización 2026-12-05

- Repetición del entrenamiento privado en [#47504934508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504934508): preparación y allowlist PASS; adquisición, entrenamiento y prueba del perfil en runtime en curso; limpieza de temporales pendiente. Todavía no se cuenta como ejecución completa.
- Nuevo arnés de corpus real: [#47504937803](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504937803), 323/323 PASS, 9/9 guardas, build/type-check PASS.
- Aceptación gold: 0/30 idiomas, 0/97 variantes.

---

## Actualización operativa — corpus real RUNTIME-30 (2026-12-05)

- CI de la nueva fragmentación por oración/grafema y métricas por componente: [#47504937803](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504937803), **323/323 PASS**, 9/9 guardas, build/type-check PASS.
- El reporte de corpus separa ocho componentes lingüísticos para 30 idiomas y deja explícito qué componente no se ejecutó por falta de paquete revisado.
- El primer entrenamiento estadístico autorizado con 30 fuentes sigue confirmado (#47502984183). La repetición #47504934508 seguía en preflight/compilación de allowlist al corte; no contar como terminada.
- Alcance del perfil: n-gramas Unicode 1–3 hasheados; no es comprensión morfosintáctica, semántica ni pragmática.
- Aceptación independiente: **0/30 idiomas y 0/97 variantes**.

---

## RUNTIME-30 — reconciliación con evidencia contextual ligada a la fuente (2026-12-05)

- Reconciliador 0.4.0: 007e50e15c4674fc37c0b11066d322262e9ddbd8. Verifica spans de pistas de significado y pragmática dentro de la ventana documental original, compara contenido por Unicode Full Case Folding y rechaza texto citado que no coincida con la fuente.
- Entrenamiento estadístico privado con corpus real autorizado #47502984183: 30/30 idiomas entrenados y 30/30 perfiles consumidos por runtime; 90 registros, 120.000 puntos de código, temporales borrados. El segundo entrenamiento #47503713294 continúa en curso sobre el código 0.6.37/0.4.0.
- API pública: 68c40ff097633539cbf854b531f1ca441d197059. Pasa el párrafo/bloque exacto y su offset UTF-16 cuando está dentro del límite de contexto.
- Regresiones: fe6543e65e48d600610f13827abce0755ddf3dfb. Incluye evidencia encontrada fuera de la oración pero dentro del párrafo, pista adulterada y ventana con oración desalineada.
- Especificación y estado: docs/LANGUAGE_INTERPRETATION_RECONCILIATION.md y ESTADO_FASE_1_30_IDIOMAS.md.
- CI focalizada RUNTIME-30 y consistencia documental: [run #47504128797](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504128797), **310/310 PASS**, 0 fallos y 9/9 controles de política; build/type-check PASS. La suite extensa anterior tuvo 1 fallo de expectativa documental (2289/2290); el test específico corregido está en verde, pero no se declara un nuevo total de la suite extensa. Aceptación lingüística gold permanece en 0/30 idiomas y 0/97 variantes.

---

## Estado vigente — RUNTIME-30, 2026-12-05

- Permiso actual: OWNER-CC0-PD-TRAINING-2026-12-05; entrenar estadísticamente solo con las 30 obras exactas de la allowlist CC0/dominio público. Política detallada: docs/EXTERNAL_CORPUS_TRAINING_POLICY.md.
- Workflow privado: https://github.com/jmpixelapp-jpg/desarrollo/blob/main/.github/workflows/runtime30-authorized-literature-training.yml. La ejecución #47502984183 terminó SUCCESS: 30/30 idiomas entrenados, 90 registros, 120.000 puntos de código y 30/30 verificaciones de consumo por runtime; perfil de 5.454.126 bytes, SHA-256 38d100360dc468610bba7f03be0fb6ebe0fdb54547d1f49fb9a3d109926b38f5. Limpieza de perfil e informe temporal SUCCESS; no artefactos ni textos subidos. La repetición sobre el runtime actualizado sigue en #47503713294.
- Salida entrenable permitida: perfil ortográfico privado de n-gramas Unicode hasheados, órdenes 1–3. No equivale a modelo semántico ni parser lingüístico.
- Cinco capas continúan activas en paralelo. El runtime profundo depende de paquetes exactos revisados; auditoría actual registrada: 90 pares con integridad de paquete, 0 aprobados por revisión independiente.
- Aceptación gold: 0/30 idiomas y 0/97 variantes. No alterar esos contadores por CI, entrenamiento estadístico o datos sin anotación humana.
- Corte completo y comandos: ESTADO_FASE_1_30_IDIOMAS.md.

---

## RUNTIME-30 — entrenamiento estadístico autorizado con literatura real (2026-12-05)

- Permiso del propietario actualizado a OWNER-CC0-PD-TRAINING-2026-12-05; allowlist cerrada de 30 fuentes (27 CC0 con derechos verificados, 2 Project Gutenberg PD-US y 1 obra PD-Indonesia).
- Nuevo ejecutor: scripts/train-approved-literature-runtime30.mjs; comando npm run train:approved-literature-runtime30.
- Perfil estadístico Unicode n-gramas 1–3 con claves SHA-256; 4.000 puntos de código de muestra por idioma; integración y verificación del scorer del runtime en 30 tags.
- El repositorio es público: no publicar artefactos, perfiles, informes de procedencia ni texto fuente. El runner los elimina tras la verificación.
- **Entrenamiento real confirmado** por #47502984183: 30/30 idiomas, 90 registros, 120.000 puntos de código, 30/30 perfiles consumidos por runtime; temporales eliminados. Segunda ejecución #47503713294 verifica la versión posterior del runtime. Aceptación lingüística gold: 0/30 y 0/97.

# ÍNDICE VIGENTE — 2026-12-05

## RUNTIME-30 — reconciliación transversal y ambigüedad (2026-12-05)

- Ledger de interpretación actualizado a esquema 1.1.0 / motor 0.3.0: preserva lecturas sintácticas alternativas por lema/UPOS, informa spans ambiguos y no confía en el estado `analyzed` cuando hay varios candidatos.
- Rechaza spans morfológicos duplicados, selecciones contextuales/pragmáticas sin candidato correspondiente y estructuras malformadas de las seis capas.
- CI dirigida #47499543420: 296/296 pruebas, 0 fallos; 9/9 controles; type-check/build PASS. Suite integral Área 1 #47499544639 en ejecución al corte.
- [Reporte técnico](docs/RUNTIME30_CROSS_LAYER_INTERPRETATION_2026-12-05.md); commits funcionales `60d8948`, `3db178f`, `a3ad45f`, `e947a14`; pruebas `5c41917`, `5bf275b`, `3303434`, `d02be73`, `b1635cc`.
- Aceptación gold continúa en 0/30 idiomas y 0/97 variantes. Sin uso de corpus externo ni entrenamiento.


## RUNTIME-30 — reporte por capa sobre literatura real (2026-12-05)

- El runner de literatura autorizado ahora registra estados por fragmento e idioma para morfología/sintaxis, significado contextual, relaciones gramaticales/semánticas y ambigüedad/pragmática.
- La ausencia de paquetes revisados se informa como `not-executed-no-reviewed-resource`; el smoke test con texto real verifica ingestión y reconstrucción, no comprensión profunda sin esos paquetes.
- Código/pruebas: commits `7bb0729` y `7b45ee3`; [reporte detallado](docs/RUNTIME30_REAL_TEXT_LAYER_COVERAGE_2026-12-05.md).
- CI: política/sintéticas #47498706279 `success` (**2.266/2.266**, 0 fallos; 9/9 controles); literatura #47498706263 pendiente sin jobs; integración #47498706320 cancelada por pushes concurrentes.
- Aceptación lingüística sigue en 0/30 idiomas y 0/97 variantes. No entrenamiento ni datos externos derivados.


## RUNTIME-30 — indexación de líneas para validación estructural (2026-12-05)

- `canonical-document-model.ts` ahora construye una sola tabla de inicios de línea (CRLF, CR y LF) y valida cada rango con búsqueda binaria. Se elimina el reescaneo del prefijo del documento por cada bloque, separador e ítem de lista.
- Prueba de regresión añadida con un documento sintético que mezcla los tres finales de línea y comprueba tanto aceptación como rechazo de un número de línea incorrecto.
- Commits: implementación `448504f`, ajuste de validación de separadores `9f4f91d`, regresión `e703a6a`.
- CI del cambio: runs `47484095057` y `47484095133` iniciados para el commit de prueba; pendientes de resultado al registrar esta entrada.

## Estado de desarrollo RUNTIME-30 — 2026-12-05

- Estado vigente: commit `99612e05f96b6134f5a4cdea22ca3971dfb432d5`; motores de morfología `0.8.0`, sintaxis `0.3.0`, contexto `0.3.0`, relaciones semánticas `0.3.0`, pragmática `0.4.0` y runtime documental `0.6.36`.
- Mejoras funcionales: tokenización morfológica automática limitada a separación por espacios y búsqueda exacta en recursos revisados; normalización Unicode de separadores para lookup sintáctico exacto; margen mínimo configurable para sentidos y patrones pragmáticos; comparación de predicados semánticos con case folding por locale.
- CI dirigido: [run 47497436323](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47497436323), 288/288 pruebas específicas y 9/9 controles de política PASS.
- Suite completa Área 1: [run 47498003227](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47498003227) terminó `success`: 2.264/2.264 pruebas, 0 fallidas; 9/9 controles suplementarios; matriz Node.js 26 Ubuntu/Windows/macOS PASS. Incluye la regresión que recorre 30 idiomas: 26 rutas de tokenización automática y 4 rutas por diccionario (zh/ja/th/vi). Compilación, auditorías de normalización Unicode, auditoría de paquetes propios y verificación de muestras originales también PASS. Adquisición/entrenamiento externo quedó `skipped`.
- Auditoría de cobertura de paquetes del mismo run: 30 paquetes base, 97 variantes, 14 familias requeridas por variante (1.358 pares requeridos); 90 pares declarados/verificados por integridad, 0 aprobados por revisión, 1.268 ausentes/no verificados. El inventario técnico no supone cobertura de producto.
- Especificaciones: [morfología](docs/LANGUAGE_MORPHOLOGY_RUNTIME.md), [sintaxis](docs/LANGUAGE_SYNTAX_RUNTIME.md), [significado contextual](docs/LANGUAGE_SEMANTIC_CONTEXT_RUNTIME.md), [relaciones semánticas](docs/LANGUAGE_SEMANTIC_RELATIONS_RUNTIME.md), [pragmática](docs/LANGUAGE_PRAGMATICS_RUNTIME.md), [reconciliación](docs/LANGUAGE_INTERPRETATION_RECONCILIATION.md).
- No se ejecutó adquisición ni entrenamiento externo en esta tanda.
- La aceptación lingüística independiente sigue en 0/30 idiomas y 0/97 variantes; las fixtures sintéticas no equivalen a validación por hablantes competentes.

## Política externa RUNTIME-30 — registro histórico sustituido (2026-12-04)

- La restricción `OWNER-CC0-PD-TEST-VALIDATION-2026-12-05` fue sustituida el 2026-12-05 por `OWNER-CC0-PD-TRAINING-2026-12-05`.
- Política actual: entrenamiento estadístico privado únicamente con las 30 obras exactas CC0/dominio público de `data/external-corpus/authorized-literature-sources-v1.json`; el perfil de n-gramas Unicode hasheados se verifica en runtime y se elimina al terminar la ejecución privada.
- Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, CC BY/SA/NC/ND y fuentes fuera de la allowlist siguen bloqueados.
- Los workflows de referencia-only documentados aquí describen ejecuciones históricas y no son la ruta de entrenamiento vigente.
- Archivos rectores: [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md), [AGENTS.md](../AGENTS.md), [registro autorizado](data/external-corpus/authorized-literature-sources-v1.json), [guard](scripts/external-corpus-policy.mjs), [política operativa](docs/EXTERNAL_CORPUS_TRAINING_POLICY.md).

## Incremento RUNTIME-30 — evidencia de candidatos lingüísticos (2026-12-04)

- Separación explícita entre evidencia de token completo y evidencia por subcadena: `src/language-evidence-candidates.ts`.
- Commit funcional: `d353afc74a6da0937deec597e1bc707d4b753cb0`.
- Bitácora: [BITACORA_DE_DESARROLLO.md](BITACORA_DE_DESARROLLO.md).
- CI pendiente; no equivale a detección lingüística calibrada ni aceptación humana.

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Ninguna espera el cierre/gate de otra para desarrollar tareas independientes. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, nunca el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Las instrucciones históricas incompatibles quedan sustituidas. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

> **REGLA OPERATIVA VIGENTE — 2026-12-04:** RUNTIME-30 (Carpeta 1), DATA-30 (Carpeta 2) y COMPRENSIÓN-30 (Carpeta 3) se desarrollan simultáneamente. Ninguna área espera el cierre de otra para implementar, probar, documentar, preparar datos o evaluar tareas independientes. Los gates son criterios separados de aceptación, no fases de autorización. Las dependencias técnicas reales condicionan únicamente la integración que las necesita; mientras tanto se continúa el resto del trabajo. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

# Índice operativo — Carpeta 1

- **Benchmark del adaptador léxico RUNTIME-30:** tres tamaños / siete iteraciones, medido en CI Node.js 22.23.5; sobrecoste observado 1,985×–2,244× frente a la pasada directa. Fixture alemana sintética, sin corpus externo. Próximo trabajo: preflight ligero y una sola pasada lingüística completa. Detalle y cifras: [estado maestro](ESTADO_FASE_1_30_IDIOMAS.md) y [spec del adaptador](docs/APPROVED_LEXICON_PACKAGE_RUNTIME.md).

- **Regresión real 30/30 de paquetes léxicos pendientes:** `tests/own-language-lexicon-real-packages.test.mjs` ejecuta el adaptador RUNTIME-30 para cada manifiesto y verifica `pending`, `loadedEntryCount: 0` y resultado `partial`; CI Área 1 `success` en commit `d6548ef`. Es una barrera de seguridad, no aceptación lingüística gold. Detalle: [especificación del adaptador](docs/APPROVED_LEXICON_PACKAGE_RUNTIME.md) y [estado maestro](ESTADO_FASE_1_30_IDIOMAS.md).

- **RUNTIME-30 — aplicación automática de paquetes léxicos, schema 1.0.0 — VALIDADO:** `processLanguageDocumentWithApprovedLexiconPackages` carga solo paquetes aprobados de variantes declaradas y mantiene `partial` cuando falta cobertura. Área 1: **2.096/2.096**; Node.js 26 Linux/Windows/macOS: **316/316** cada uno. Integración: Áreas 1/2/3 **2.096/1.235/2.661 PASS** y contratos reales **23/23 PASS** en los pasos sustantivos; el workflow global se canceló por cambios concurrentes después de ejecutarlos. Evidencia y límites: [estado maestro](ESTADO_FASE_1_30_IDIOMAS.md), [especificación](docs/APPROVED_LEXICON_PACKAGE_RUNTIME.md), [pruebas](tests/language-document-lexicon-package-runtime.test.mjs).

- **RUNTIME-30 0.6.20 / schema 1.2.0 — pipeline lingüístico ampliado:** mantiene la puerta estricta 30/30 de `processLanguageDocumentBatch` y agrega perfiles morfológicos (`morphologyProfiles`) y sintácticos (`syntaxProfiles`). Sintaxis por plantilla exacta: árbol de dependencias, constituyentes y relaciones entre cláusulas. El loader exige manifiesto propio, variante exacta, revisión y SHA-256 real. Los borradores de 60 muestras base y 67 regionales se transforman en candidatos trazables, no en paquetes activos. CI Área 1 [#47458358747](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47458358747): success; suite completa, benchmark, auditorías de paquetes y muestras PASS; Node.js 26 Ubuntu/Windows/macOS success. Aceptación gold: 0/30 y 0/97; CI técnica no sustituye revisión humana. Especificaciones: [runtime](docs/LANGUAGE_DOCUMENT_RUNTIME.md), [morfología](docs/LANGUAGE_MORPHOLOGY_RUNTIME.md), [sintaxis](docs/LANGUAGE_SYNTAX_RUNTIME.md), [estado](ESTADO_FASE_1_30_IDIOMAS.md).

- **RUNTIME-30 — segmentación numérica regional:** `src/language-segmenter.ts` aplica primero el override numérico exacto del tag regional y hereda la política base solo cuando no hay override. Regresión integrada para los 67 tags: `tests/regional-punctuation-runtime-coverage.test.mjs`; detalle en `docs/LANGUAGE_SEGMENTER.md`.

> **POLÍTICA VIGENTE — 2026-12-05:** OWNER-CC0-PD-TRAINING-2026-12-05 permite entrenamiento estadístico privado solo con las 30 fuentes exactas de la allowlist CC0/dominio público. scripts/train-approved-literature-runtime30.mjs genera un perfil de n-gramas Unicode hasheados y lo verifica en el runtime en 30/30 tags. El repositorio es público; CI no sube el perfil ni el informe y elimina todo el material temporal. No es un modelo neuronal ni valida comprensión gold. Tatoeba, Common Voice, UD, LitBank, StorySparkQA y adaptadores no listados siguen bloqueados.

> **Validación terminal en main — 2026-12-04:** [Área 1 #47278461730](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461730) `success`, 2.005/2.005; matriz Node.js 26 Linux/Windows/macOS `success`. [Integración transversal #47278461668](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461668) `success`: Área 1 2.005/2.005, Área 2 1.204/1.204, Área 3 2.583/2.583, integración real 23/23. Guards [#47278461805](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461805), [#47278461678](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461678) y [#47278461629](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461629) `success`; adquisición/entrenamiento externo [#47278461768](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461768) `skipped`. Aceptación gold: 0/30 y 0/97; ver [estado detallado](ESTADO_FASE_1_30_IDIOMAS.md).



## RUNTIME-30 — cinco frentes lingüísticos (directiva 2026-12-04)

La especificación [RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md](docs/RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md) fija el trabajo activo en: morfología/sintaxis; significado contextual; relaciones gramaticales/semánticas; ambigüedad, idioms, pragmática y matices culturales; validación independiente por hablantes competentes. Distingue código integrado de borradores candidatos y revisión gold. Estado de aceptación del último corte: 0/30 idiomas y 0/97 variantes. No marcar el frente como completo por CI técnica.

## RUNTIME-30 — sintaxis por dependencias, constituyentes y cláusulas (2026-12-04)

`processLanguageDocument(input)` puede comparar oraciones con anotaciones sintácticas exactas aprobadas. Devuelve árbol de dependencias, spans jerárquicos de constituyentes y relaciones entre cláusulas con conectores; conserva ambigüedad y no generaliza a frases no vistas. Los spans se normalizan por UTF-16, permiten contención jerárquica y rechazan cruces parciales.

Importador de candidatos: `npm run prepare:runtime-syntax-candidates --prefix 1` genera 127 filas (60 base + 67 regionales) con hash y procedencia. Siguen pendientes de revisión de hablantes/derechos, `goldCount=0`, sin integración a paquetes. Detalle: [LANGUAGE_SYNTAX_RUNTIME.md](docs/LANGUAGE_SYNTAX_RUNTIME.md), [importador](scripts/prepare-runtime-syntax-candidates.mjs).

## RUNTIME-30 — lookup morfológico por la API pública (2026-12-04)

Primer recorrido opcional integrado: `processLanguageDocument(input)` puede ejecutar lookup de formas revisadas con lema, UPOS, FEATS, ambigüedad y offsets UTF-16. Motor 0.6.19 / schema 1.1.0. CI Área 1 [#47453166543](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47453166543): **2.100/2.100 PASS**, type-check/build y matriz Node.js 26 Linux/Windows/macOS success. Fixtures sintéticos 30/30; no equivalen a gold ni validación lingüística. Límites y próximos pasos: [LANGUAGE_MORPHOLOGY_RUNTIME.md](docs/LANGUAGE_MORPHOLOGY_RUNTIME.md).

## Permiso vigente para fuentes externas

- [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md): permiso específico para la allowlist CC0/dominio público de 30 fuentes y salidas privadas limitadas.
- [AGENTS.md](../AGENTS.md): allowlist, límites de privacidad y verificaciones obligatorias por fuente.
- [EXTERNAL_CORPUS_TRAINING_POLICY.md](docs/EXTERNAL_CORPUS_TRAINING_POLICY.md): resumen operativo de permiso, bloqueos legacy y aceptación; prevalecen AGENTS.md y PROJECT_PERMISSIONS.md.
- [Informe de corpus externo](INFORME_ESTADO_CORPUS_EXTERNO_2026-12-03.md): resultados históricos; no prueban adquisición o persistencia en el estado actual.

## Herramientas externas históricas — sujetas a revisión de licencia y adaptación

Los lanzadores `ENTRENAR_30_IDIOMAS.bat`, `ADQUIRIR_30_IDIOMAS.bat`, los importadores Tatoeba/Common Voice y el descargador Mozilla Data Collective no se deben ejecutar a ciegas. Antes de reactivarlos, comprobar si aceptan manifiestos de licencia, derechos de los textos subyacentes, privacidad, hashes y splits separados. Un pipeline que no garantice esos controles permanece bloqueado; este bloqueo técnico no revoca el permiso general para incorporar fuentes lícitas.


**Prioridad operativa vigente: RUNTIME-30 (instrucción directa del propietario, 2026-12-04).** Trabajar en procesamiento funcional integrado de los 30 idiomas: entrada real TXT/Markdown, pipeline público, estructura canónica, escritura, segmentación, offsets, resultados y límites. No continuar lotes de contenido salvo que el propietario vuelva a cambiar explícitamente la prioridad. Los corpus externos/entrenamiento y CONTENIDO-30 no aumentan el contador RUNTIME-30.

## DATA-181 — recuperación de adquisición — REGISTRO HISTÓRICO; NO EJECUTAR

El procedimiento anterior para reutilizar Tatoeba y reintentar UD quedó revocado el 3 de diciembre de 2026. `REINTENTAR_UD_30_IDIOMAS.bat` es un launcher bloqueado que devuelve el código 9. La guía [DATA-153 / DATA-181](docs/DATA_153_WINDOWS_PRIVATE_CORPUS_LAUNCHER.md) se conserva solo como historial; no ejecutar sus instrucciones ni reactivar la adquisición.

## Corte operativo verificado — 2026-12-03

[Informe de cierre y gates pendientes de RUNTIME-30](docs/RUNTIME30_CIERRE_OPERATIVO_2026-12-03.md). La matriz Node.js 26 en Windows, macOS y Linux pasó; el lanzador Windows pasó en dry-run (sin descargar corpus). La adquisición Tatoeba de 115.414 registros y el perfil estadístico 30/30 están acreditados solo en runner temporal, no persistidos en el PC. Para ejecutar los checks específicos: `npm run verify:runtime-30`. No declarar completa la segmentación léxica gold de zh/ja/th/vi ni la revisión por hablantes nativos.

## Orden de lectura
1. [Mandato operativo](INSTRUCCIONES_IA.md)
2. [Responsabilidad y criterios de aceptación](RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md)
3. [Arquitectura maestra y puertas de fase](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md)
4. [Matriz de cobertura de idiomas](docs/MATRIZ_COBERTURA_30_IDIOMAS.md)
5. [Prueba integrada de 30 idiomas, muestras y límites](docs/RUNTIME30_INTEGRATION_TESTS.md)
6. [Estado actual por idioma y resultados CI](ESTADO_FASE_1_30_IDIOMAS.md)
**Aviso de supersesión:** las campañas históricas Tatoeba/CC BY no quedan reactivadas. Prevalece OWNER-CC0-PD-TRAINING-2026-12-05: solo el nuevo ejecutor train-approved-literature-runtime30.mjs puede entrenar con las 30 fuentes exactas CC0/dominio público. No ejecutar ni rehabilitar pipelines genéricos antiguos.

7. [Nuevo punto de entrada RUNTIME-30](docs/LANGUAGE_DOCUMENT_RUNTIME.md), [política candidata de puntuación](src/language-punctuation-policy.ts), [perfiles y segmentación](docs/LANGUAGE_RUNTIME_PROFILE.md), [segmentador](docs/LANGUAGE_SEGMENTER.md), [integridad Unicode](docs/UNICODE_GRAPHEME_AUDIT.md), [offsets UTF-16](docs/BYTE_UTF16_OFFSET_MAP.md)
8. [Puente de evidencia hacia Área 3](docs/AREA1_AREA3_JSONL_EVIDENCE_BRIDGE.md)
9. Revisar tests y exports de src/ antes de modificar.

## Revisión de nuevos candidatos externos

[HPLT v2, MaCoCu-Genre y Mihai: revisión de licencia, dominio y límites](docs/EXTERNAL_CORPUS_SOURCE_CANDIDATES_REVIEW_2026-12-02.md). Ningún paquete de esa lista se considera incorporado o autorizado hasta resolver los derechos del texto subyacente.

## Matriz externa por idioma

[`language-source-signals-2026-12-03.json`](data/external-corpus/language-source-signals-2026-12-02.json): evidencia Tatoeba/Common Voice, licencia, locale exacto/variante y estado de persistencia para los 30 objetivos. Test: `tests/external-corpus-language-source-signals.test.mjs`.

## DATA-138 — adquisición ampliada en validación

Ficha operativa: [DATA-138, Tatoeba hasta 4.000 registros por idioma](docs/DATA_138_TATOEBA_4000_PER_LANGUAGE_E2E.md). El intento anterior quedó bloqueado por whitespace periférico y se corrigió en DATA-146. El informe `INFORME_ESTADO_CORPUS_EXTERNO_2026-12-03.md` registra luego el workflow 47147924209: 115.414 filas, auditoría y lector PASS, y perfil estadístico 30/30. La retención fue runner temporal: no hubo persistencia local.

## Cobertura integrada de corpus externos

Corte 2026-12-02: [matriz Tatoeba + Common Voice para los 30 idiomas](docs/EXTERNAL_CORPUS_COVERAGE_SNAPSHOT_2026-12-02.md). Mantener diferenciados resultados de muestra, paquetes listados, descargas, importación y entrenamiento.

## DATA-146 — filtro de texto Tatoeba con espacios periféricos

[Incidente, corrección y evidencia CI](docs/DATA_146_TATOEBA_EDGE_WHITESPACE_FILTER.md). La ingesta descarta texto con whitespace inicial/final sin reescribir transcripciones; auditoría y lector mantienen el mismo contrato.

## DATA-146 — filtro Tatoeba de whitespace periférico

[DATA-146](docs/DATA_146_TATOEBA_EDGE_WHITESPACE_FILTER.md). Área 1 CI 1.767/1.767 PASS; lector bloqueaba una fila árabe en el ensayo temporal de 115.414, ahora descartada por el importador/auditoría.

## DATA-145 — transición segura de checkpoint a archivo final

[Contrato DATA-145](docs/DATA_145_FINALIZATION_MARKER_RECOVERY.md). El marcador `finalizingLanguages` autoriza únicamente la reconciliación de snapshots completos e idénticos después de una interrupción.

## DATA-144 — adquisición reanudable y checkpoints privados

[Contrato DATA-144](docs/DATA_144_RESUMABLE_TATOEBA_ACQUISITION.md). Guarda snapshots JSONL tras cada página, valida contenido y licencias al reanudar, reutiliza idiomas completos y bloquea checkpoints parciales en auditoría/entrenamiento. CI de la versión actual de Área 1: 1.765/1.765 PASS; integración cruzada de la última revisión en curso.

## DATA-143 — presupuesto global de reintentos

[Contrato del presupuesto compartido y circuito abierto](docs/DATA_143_ACQUISITION_WIDE_RETRY_BUDGET.md). Limita los reintentos de toda la adquisición y evita repetir llamadas tras timeouts/429 sostenidos.

## DATA-143 — presupuesto de reintentos y circuito abierto

[DATA-143](docs/DATA_143_ACQUISITION_WIDE_RETRY_BUDGET.md). Área 1 CI: 1.761/1.761 PASS; integración cruzada #47026616684 falló solo en el test de puntuación 955 de Carpeta 3.

## DATA-142 — telemetría de adquisición por página

[Descripción y contrato de telemetría segura](docs/DATA_142_TATOEBA_PAGE_PROGRESS_TELEMETRY.md). Emite contadores tras cada página y no incluye datos de transcripción, URLs ni identificadores de origen.

## DATA-141 — estabilidad de adquisición Tatoeba

[Detalle de límites de espera y regresión](docs/DATA_141_TATOEBA_RETRY_AFTER_BOUND.md). Un `Retry-After` superior al límite de dos minutos detiene la consulta sin entrenar con una adquisición parcial.

## DATA-140 — pipeline completo de corpus a perfil

[Guía de DATA-140](docs/DATA_140_PRIVATE_CORPUS_TO_PROFILE_PIPELINE.md). Un comando local ejecuta adquisición, auditoría, manifiesto, lectura verificada y entrenamiento estadístico; bloquea el modelo si la entrada no pasa las puertas. No es LLM ni comprensión narrativa.

## DATA-139 — entrenador estadístico de perfiles Unicode

[Guía del entrenador](docs/CHARACTER_NGRAM_PROFILE_TRAINING.md). Consume únicamente manifiestos privados verificados; genera frecuencias de caracteres hasheadas por idioma. No equivale a LLM ni comprensión narrativa.

## Corpus externo — historial de autorizaciones revocadas; no ejecutar ni entrenar

La disponibilidad de Common Voice 27.0 se mantiene separada de la adquisición real; revisar [política](docs/EXTERNAL_CORPUS_TRAINING_POLICY.md) y [auditoría del catálogo](docs/COMMON_VOICE_V27_PACKAGE_CATALOG_AUDIT.md). No contar paquetes listados como descargados/importados/entrenados.

## Organización de la carpeta
- src/: runtime de idioma, escritura, segmentación, Unicode, offsets y lectores/estructuración documental.
- data/: recursos propios y muestras sintéticas claramente etiquetadas.
- scripts/: auditorías, generación/validación e ingesta de recursos.
- tests/: pruebas unitarias e integración.

## Entrega a Carpeta 2
Proporcionar metadatos de idioma/escritura, segmentación, offsets, versión del procesador, límites y estado de soporte. No enviar interpretaciones narrativas.

## Criterio de cierre
RUNTIME-30 no se declara completo hasta que cada uno de los 30 idiomas tenga procesamiento integrado y pruebas específicas. La presencia de 30 manifiestos o recursos no es suficiente.

## Continuidad de contenido regional — 2026-12-01

Último lote publicado: `own-regional-lexical-variation-67-v0.1.0.jsonl` (67 entradas, 67 tags regionales, una por etiqueta). Próximo contenido: diálogos y micro-narrativas originales por tag, más paradigmas regionales candidatos. Consultar `docs/OWN_REGIONAL_LEXICAL_VARIATION_67.md` y no confundir contenido creado con validación humana ni DATA-30 aprobado.

## Último lote regional — 2026-12-01

`own-regional-dialogue-micronarrative-67-v0.1.0.jsonl` amplía cada una de las 67 variantes regionales con un diálogo de dos turnos y una micro-narrativa. Son 134 unidades de contenido nuevo. Próxima prioridad: paradigmas morfológicos y ejemplos sintácticos candidatos por variante. Ver `docs/OWN_REGIONAL_DIALOGUE_MICRONARRATIVE_67.md`.



## Continuidad de contenido — 2026-12-01

Último lote base: `data/own-language-packs/drafts/own-original-information-structure-reported-speech-60-v0.1.0.jsonl` (60 registros; 30 tópico–comentario + 30 discurso indirecto). Ficha: `docs/OWN_ORIGINAL_INFORMATION_STRUCTURE_REPORTED_SPEECH_60.md`. Siguiente lote propuesto: foco contrastivo/realce y preguntas indirectas, una de cada clase por idioma. No confundir el lote de borradores con aprobación lingüística, corpus empírico o aceptación RUNTIME-30.



## Continuidad de contenido — 2026-12-01

Último lote base: `data/own-language-packs/drafts/own-original-contrastive-focus-indirect-questions-60-v0.1.0.jsonl` (30 ejemplos de foco contrastivo + 30 interrogativas indirectas, cobertura 30/30). Ficha: `docs/OWN_ORIGINAL_CONTRASTIVE_FOCUS_INDIRECT_QUESTIONS_60.md`. Próxima tanda propuesta: evidencialidad reportativa y reformulación/eco correctivo, 30 por familia. Los borradores no son corpus empírico, gold ni aceptación de RUNTIME-30.



## Continuidad de contenido — 2026-12-01

Último lote base: `data/own-language-packs/drafts/own-original-reportative-evidence-discourse-self-repair-60-v0.1.0.jsonl` (30 evidenciales reportativos + 30 autocorrecciones, cobertura 30/30). Ficha: `docs/OWN_ORIGINAL_REPORTATIVE_EVIDENCE_DISCOURSE_SELF_REPAIR_60.md`. Próxima tanda propuesta: evidencialidad testimonial/observacional y reformulación metalingüística, 30 por familia. Los borradores no son corpus empírico, gold ni aceptación de RUNTIME-30.


## Última tanda CONTENIDO-30

`data/own-language-packs/drafts/own-original-testimonial-observation-metalinguistic-reformulation-60-v0.1.0.jsonl`: 30 observaciones testimoniales auditivas con testigo identificado + 30 reformulaciones metalingüísticas, 30/30 idiomas. Ficha: `docs/OWN_ORIGINAL_TESTIMONIAL_OBSERVATION_METALINGUISTIC_REFORMULATION_60.md`. Prevalidación estructural sin errores de spans; borradores IA pendientes de revisión y sin integración.


## Última tanda CONTENIDO-30

`data/own-language-packs/drafts/own-original-testimonial-observation-metalinguistic-reformulation-60-v0.1.0.jsonl`: 30 observaciones testimoniales auditivas con testigo identificado + 30 reformulaciones metalingüísticas, cobertura 30/30. Ficha: `docs/OWN_ORIGINAL_TESTIMONIAL_OBSERVATION_METALINGUISTIC_REFORMULATION_60.md`. Prevalidación sin errores de spans; borradores IA pendientes de revisión, no integrados.



## Última tanda CONTENIDO-30

`data/own-language-packs/drafts/own-original-alternative-coordination-resultative-clauses-60-v0.1.0.jsonl`: 30 disyunciones coordinadas + 30 cláusulas consecutivas/resultativas, cobertura 30/30. Ficha: `docs/OWN_ORIGINAL_ALTERNATIVE_COORDINATION_RESULTATIVE_CLAUSES_60.md`. Prevalidación sin errores de spans, 60 IDs únicos; borradores IA pendientes de revisión, sin integración.


## Nuevo lote base — 2026-12-02

`data/own-language-packs/drafts/own-original-negation-reciprocity-60-v0.1.0.jsonl`: 30 construcciones de negación oracional + 30 construcciones recíprocas, dos registros en cada uno de los 30 idiomas base. Ficha: `docs/OWN_ORIGINAL_NEGATION_RECIPROCITY_60.md`. Verificador: `npm run verify:negation-reciprocity`. Estado: borradores originales asistidos; revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold, no integración.


## Validación CI — OWN-BASE-NEGATION-RECIPROCITY-60

Workflow [#46807624819](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46807624819): type-check/build Carpeta 1 PASS; suite Carpeta 1 **1192/1192 PASS**, incluidos los cuatro tests nuevos (870–873). Fallo global ajeno en Carpeta 3: `src/narrative-event-entity-linking.ts:36`. Ver `docs/OWN_ORIGINAL_NEGATION_RECIPROCITY_60.md`.


## Nuevo lote base — 2026-12-02

`data/own-language-packs/drafts/own-original-reflexive-causative-60-v0.1.0.jsonl`: 30 eventos reflexivos + 30 construcciones causativas, dos registros en cada uno de los 30 idiomas base. Ficha: `docs/OWN_ORIGINAL_REFLEXIVE_CAUSATIVE_60.md`. Verificador: `npm run verify:reflexive-causative`. Borradores IA; revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold ni integración.


## Validación CI — OWN-BASE-REFLEXIVE-CAUSATIVE-60

Workflow [#46808251300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46808251300): type-check/build Carpeta 1 PASS; suite Carpeta 1 **1196/1196 PASS**, incluidos los cuatro tests nuevos (881–884). Fallo global ajeno en Carpeta 3: `src/narrative-event-entity-linking.ts:36`. Ver `docs/OWN_ORIGINAL_REFLEXIVE_CAUSATIVE_60.md`.


## Nuevo lote base — 2026-12-02

`data/own-language-packs/drafts/own-original-possession-existential-60-v0.1.0.jsonl`: 30 predicaciones posesivas + 30 predicaciones existenciales, dos registros por cada idioma base. Ficha: `docs/OWN_ORIGINAL_POSSESSION_EXISTENTIAL_60.md`. Verificador: `npm run verify:possession-existential`. Estado: borradores propios asistidos; revisión nativa, derechos y privacidad pendientes; no corpus empírico humano, no gold, no integración.


## Validación CI — OWN-BASE-POSSESSION-EXISTENTIAL-60

Workflow [#46809041509](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46809041509): type-check/build Carpeta 1 PASS; suite Carpeta 1 **1200/1200 PASS**, tests del lote 881–884. Workflow global con fallos ajenos en Carpetas 2 y 3; se detallan en `docs/OWN_ORIGINAL_POSSESSION_EXISTENTIAL_60.md`.


## Nuevo lote base — 2026-12-02

`data/own-language-packs/drafts/own-original-instrumental-comitative-60-v0.1.0.jsonl`: 30 instrumentales inanimados + 30 comitativos humanos, dos registros por cada idioma base. Ficha: `docs/OWN_ORIGINAL_INSTRUMENTAL_COMITATIVE_60.md`. Verificador: `npm run verify:instrumental-comitative`. Borradores propios asistidos; revisión nativa, derechos y privacidad pendientes; no corpus empírico, no gold ni integración.


## Validación CI — OWN-BASE-INSTRUMENTAL-COMITATIVE-60

Workflow [#46810182436](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46810182436): Carpeta 1 type-check/build PASS, suite **1204/1204 PASS**, tests del lote 860–863. Carpeta 2 suite 986/986 PASS. Workflow global bloqueado únicamente por TS1127 en Carpeta 3; detalle en `docs/OWN_ORIGINAL_INSTRUMENTAL_COMITATIVE_60.md`.


## Nuevo lote CONTENIDO-30 — 2026-12-02

`data/own-language-packs/drafts/own-original-nominalization-apposition-60-v0.1.0.jsonl`: 30 nominalizaciones eventivas + 30 aposiciones explicativas, cobertura 30/30. Ficha: `docs/OWN_ORIGINAL_NOMINALIZATION_APPOSITION_60.md`. Verificador: `npm run verify:nominalization-apposition`. Estado: borradores originales asistidos, candidate; revisión competente, derechos y privacidad pendientes; no corpus empírico, no gold, no integración. Próxima continuación: auditar de nuevo los JSONL y fichas y seleccionar fenómenos realmente ausentes.


## CI confirmada — OWN-BASE-NOMINALIZATION-APPOSITION-60

Workflow [#46817805097](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46817805097): Carpeta 1 type-check/build PASS; suite **1228/1228 PASS**, incluidos los tests 890–893 del lote. Integración cruzada **23/23 PASS**. Fallo global ajeno a Carpeta 1: Carpeta 3, test 1407 de `narrative-temporal-relation-candidates.test.mjs` (caso `bn`, esperaba `candidate`, recibió `ambiguous`). No editar Carpeta 3.


## Nuevo lote CONTENIDO-30 — 2026-12-02

`data/own-language-packs/drafts/own-original-greeting-farewell-60-v0.1.0.jsonl`: 30 saludos/aperturas fáticas + 30 despedidas con referencia explícita a contacto posterior, cobertura 30/30. Ficha: `docs/OWN_ORIGINAL_GREETING_FAREWELL_60.md`. Verificador: `npm run verify:greeting-farewell`. Son borradores originales asistidos, candidate; revisión competente, derechos y privacidad pendientes; no corpus empírico, no gold, sin integración. No sumar a DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CI confirmada — OWN-BASE-GREETING-FAREWELL-60

Workflow [#46818641557](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46818641557): Carpeta 1 type-check/build PASS; suite **1232/1232 PASS**, tests del lote 864–867; integración cruzada **23/23 PASS**, Área 3 **1558/1558 PASS**. Fallo global ajeno en Área 2: suite **1008/1019**, 11 fallos en `2/tests/`, incluidos desajustes de versiones de handlers y una aserción de rango DATA-52. No modificar Área 2 desde Carpeta 1.


## Nuevo lote CONTENIDO-30 — 2026-12-02

`data/own-language-packs/drafts/own-original-manner-frequency-60-v0.1.0.jsonl`: 30 modificadores adverbiales de manera + 30 adverbiales de frecuencia de eventos, cobertura 30/30. Ficha `docs/OWN_ORIGINAL_MANNER_FREQUENCY_60.md`. Verificador: `npm run verify:manner-frequency`. Borradores originales asistidos, candidate; revisión competente, derechos y privacidad pendientes; no corpus empírico, no gold ni integración. No sumar a DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CI confirmada — OWN-BASE-MANNER-EVENT-FREQUENCY-60

Workflow [#46819351555](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46819351555): carpeta 1 type-check/build y suite PASS; auditoría QA 30 idiomas/97 variantes PASS; integración cruzada 23/23 PASS. Workflow global FAILURE por suites de áreas 2 y 3. No atribuir esos fallos a esta entrega ni modificar las otras carpetas.


## Nuevo lote CONTENIDO-30 — distributividad y lectura colectiva

`data/own-language-packs/drafts/own-original-distributive-collective-60-v0.1.0.jsonl`: 30 lecturas distributivas y 30 colectivas, cobertura 30/30. Ficha `docs/OWN_ORIGINAL_DISTRIBUTIVE_COLLECTIVE_60.md`. Verificador: `npm run verify:distributive-collective`. Borradores originales asistidos, candidate; revisión competente, derechos y privacidad pendientes. No corpus humano, gold ni integración; no sumar a DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CI confirmada — OWN-BASE-DISTRIBUTIVE-COLLECTIVE-60

Workflow [#46820129234](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46820129234) SUCCESS: Área 1 1240/1240 PASS; Área 2 1019/1019; Área 3 1569/1569; integración cruzada 23/23. Los cuatro tests del lote están incluidos en Área 1. Revisión humana y estados de derechos/privacidad siguen pendientes.


## Nuevo lote CONTENIDO-30 — duración y plazo límite

`data/own-language-packs/drafts/own-original-duration-deadline-60-v0.1.0.jsonl`: 30 duraciones de evento + 30 plazos límite, cobertura 30/30. Ficha `docs/OWN_ORIGINAL_DURATION_DEADLINE_60.md`. Verificador: `npm run verify:duration-deadline`. Borradores originales asistidos, candidate; revisión competente, derechos y privacidad pendientes. No corpus humano, gold ni integración; no sumar a DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CI confirmada — OWN-BASE-DURATION-DEADLINE-60

Workflow [#46820813689](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46820813689) SUCCESS: Área 1 1244/1244 PASS (tests del lote 856–859); Área 2 1019/1019; Área 3 1570/1570; integración cruzada 23/23. Auditorías lingüísticas e ingesta PASS. La revisión humana y los estados de derechos/privacidad siguen pendientes.


## DATA-67 — nuevo lote base: condicionales y cláusulas relativas (2026-12-02)

Se añadieron 60 borradores originales: 30 condicionales abiertos y 30 relativas restrictivas, uno de cada clase en cada uno de los 30 idiomas base. Archivo: `data/own-language-packs/drafts/own-original-conditional-relative-clauses-60-v0.1.0.jsonl`. Ficha: `docs/OWN_ORIGINAL_CONDITIONAL_RELATIVE_CLAUSES_60.md`. Verificador: `npm run verify:conditional-relative`; pruebas: `tests/own-conditional-relative-clauses-60.test.mjs`. Estados candidate y revisión nativa/derechos/privacidad pendientes; no es corpus humano, gold ni integrado. No incrementa DATA-30/RUNTIME-30/COMPRENSIÓN-30.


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


## DATA-73 — condicionales contrafactuales y remotos en 30 idiomas (2026-12-02)

Se añadieron 60 oraciones candidatas originales, dos por cada idioma base: 30 condicionales pasados contrafactuales candidatos y 30 condicionales hipotéticos remotos. Archivo: `data/own-language-packs/drafts/own-original-counterfactual-hypothetical-60-v0.1.0.jsonl`. Ficha: `docs/OWN_ORIGINAL_COUNTERFACTUAL_HYPOTHETICAL_60.md`. Verificador: `npm run verify:counterfactual-hypothetical`; diez pruebas en `tests/own-counterfactual-hypothetical-60.test.mjs`. Se anotan condición, consecuencia, señales y offsets UTF-16. Se distinguen explícitamente de los condicionales abiertos DATA-67; no se asume un sistema modal uniforme entre lenguas. Borradores IA candidate; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## DATA-74 — preguntas directas de razón y manera en los 30 idiomas (2026-12-02)

Se añadieron 60 preguntas directas originales, una de razón/causa (*por qué*) y otra de manera/método (*cómo*) por cada idioma base. Archivo: `data/own-language-packs/drafts/own-original-direct-wh-reason-manner-60-v0.1.0.jsonl`. Ficha: `docs/OWN_ORIGINAL_DIRECT_WH_REASON_MANNER_60.md`. Verificador: `npm run verify:direct-wh-reason-manner`; diez pruebas en `tests/own-direct-wh-reason-manner-60.test.mjs`. Se anotan expresión interrogativa, función semántica, tipo de respuesta, posición superficial y offsets UTF-16. Completa DATA-71/72 sin repetir agente, lugar, objeto ni tiempo. Borradores IA candidate; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## DATA-148 — progreso seguro del perfil Unicode

[DATA-148](docs/DATA_148_SAFE_TRAINING_PROGRESS.md). Área 1 CI: 1.778/1.778 PASS; prueba de privacidad del evento cada 1.000 registros aprobada. Integración cruzada #47030806198: success.



## DATA-147 — control de calidad de corpus externo antes de entrenar

[DATA-147](docs/DATA_147_EXTERNAL_CORPUS_QUALITY_AUDIT.md). Analiza mediante el lector streaming verificado el volumen, duplicados, fuentes/licencias, longitudes, diversidad Unicode y escrituras por idioma. El informe es agregado y privado; el pipeline bloquea entrenamiento si el número de filas o SHA-256 no coincide con el manifiesto.

## DATA-149 — candidato de habla espontánea para variante regional

[DATA-149](docs/DATA_149_COMMON_VOICE_SPONTANEOUS_SHARED_TASK_CANDIDATE.md). Se documenta un bundle oficial CC0 con train/dev para 21 locales; `el-CY` queda como candidato regional separado. No descargado, importado ni incorporado al entrenamiento; no aumenta cobertura base 30/30.


## DATA-150 — aceleración del hash de n-gramas

El perfil estadístico acumula primero las frecuencias por forma distinta en memoria y calcula SHA-256 una sola vez por n-grama único, al finalizar cada orden. El artefacto conserva únicamente claves hash; no persiste textos ni n-gramas literales. El test de regresión y el benchmark sintético comparativo se ejecutan desde `npm test`; la CI de esta revisión está en marcha. [Ficha DATA-150](docs/DATA_150_NGRAM_HASH_DEDUP_OPTIMIZATION.md).


## DATA-151 — volumen de corpus por idioma

El resultado del pipeline informa mínimo, mediana, máximo, promedio y número de idiomas que alcanzan 100/1.000/2.000/4.000 filas. Las bandas describen el equilibrio del corpus sin convertir una fila en suficiencia ni imponer una aceptación automática. CI inicial: Carpeta 1 1.779/1.779 PASS e integración cruzada success. [Ficha DATA-151](docs/DATA_151_PER_LANGUAGE_VOLUME_DISTRIBUTION.md).


## DATA-152 — auditoría de fuentes externas adicionales

Se revisaron Leipzig, OPUS y Wikimedia. Leipzig y OPUS quedan bloqueados hasta verificar la licencia exacta por paquete/corpus; Wikimedia queda como candidato que requiere atribución por página y exclusión de fair use. No se descargó ni importó ningún dato de estas fuentes; la cobertura 30/30 no cambia. [Ficha DATA-152](docs/DATA_152_ADDITIONAL_CORPUS_SOURCE_LICENSE_AUDIT.md).


## DATA-153 — ejecución privada desde Windows

Se añadió `scripts/prepare-private-training-data.ps1` para instalar dependencias y lanzar el pipeline privado de los 30 idiomas, con opciones de límite, CC0, reanudación, sobrescritura explícita, dry-run y ruta privada externa. El script no imprime transcripciones ni versiona corpus/perfiles. Debe ejecutarse en el PC del propietario para crear la copia persistente local. [Ficha DATA-153](docs/DATA_153_WINDOWS_PRIVATE_CORPUS_LAUNCHER.md).


La prueba Windows del lanzador PowerShell también pasó en [workflow #47033010559](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47033010559); fue un dry-run seguro, sin adquisición.


## DATA-154 — progreso al iniciar idioma

[DATA-154](docs/DATA_154_TATOEBA_LANGUAGE_START_PROGRESS.md). La adquisición emite `tatoeba-language-started` antes de la primera llamada de cada idioma; el evento incluye solo códigos e índices y se propaga a GitHub Actions y PowerShell.


DATA-154: evento de inicio por idioma añadido; CI #47035668966 1.782/1.782 PASS; Windows #47034828090 success; integración cruzada #47035852157 success. El lote real DATA-138 está completado: 115.414 filas, 30/30 idiomas; datos temporales en RUNNER_TEMP.


## DATA-138 — adquisición real verificada

[DATA-138](docs/DATA_138_TATOEBA_4000_PER_LANGUAGE_E2E.md): workflow #47032338129 success; 115.414 filas Tatoeba, 30/30, cero errores, auditoría sin incidencias, manifiesto/lector/DATA-147 coincidentes y perfil entrenado. Los datos del runner son temporales; la copia local requiere DATA-153.

## DATA-157 — ampliación Common Voice Tamil/Urdu

[DATA-157](docs/COMMON_VOICE_TRANSCRIPT_IMPORT.md): el lanzador importa TSV train CC0 locales de Tamil y Urdu antes del pipeline combinado. La descarga la realiza el propietario en Mozilla Data Collective; a fecha de esta actualización no hay filas Common Voice reales incorporadas.


## DATA-157 — top-up Tamil/Urdu Common Voice

[DATA-157](docs/DATA_157_COMMON_VOICE_TAMIL_URDU_TOPUP.md). Se añadieron opciones PowerShell para importar `train.tsv`/`train.tsv.gz` CC0 locales y luego combinar las filas con Tatoeba. Requiere descarga manual en Mozilla Data Collective; sin TSV no hay filas Common Voice nuevas que contar.


## DATA-160 — ampliar corpus local sin volver a adquirir Tatoeba

El lanzador ahora admite `-ReuseExistingTatoeba`: exige auditoría completa del último lote privado (30/30, sin errores/parciales) y compara los SHA-256 antes de regenerar manifiesto/perfil; no consulta la red ni borra el corpus. Úsalo junto con los TSV Common Voice locales. [Guía DATA-153](docs/DATA_153_WINDOWS_PRIVATE_CORPUS_LAUNCHER.md).


## DATA-160 — reutilización auditada del corpus Tatoeba local

[DATA-160](docs/DATA_160_TATOEBA_REUSE_FOR_LOCAL_TOPUPS.md). `-ReuseExistingTatoeba` evita repetir la adquisición y revalida resumen, 30 archivos, conteos y SHA-256 antes de regenerar manifiesto y perfil combinado.

## RUNTIME-30 — dígitos Unicode suplementarios y spans numéricos
- [Regresión de dígitos suplementarios](docs/UNICODE_SUPPLEMENTARY_NUMERIC_PUNCTUATION.md): comprueba separadores decimal/de agrupación junto a dígitos fuera del BMP y offsets absolutos UTF-16 exactos; es cobertura sintética de runtime, no validación nativa de formatos regionales.
- La prueba `tests/language-segmenter.test.mjs` comprueba además que los dígitos matemáticos suplementarios con separadores regionales se mantienen como un único token numérico con spans absolutos exactos; detalle en `docs/UNICODE_SUPPLEMENTARY_NUMERIC_PUNCTUATION.md`.

## RUNTIME-30 — relaciones gramaticales por evidencia cruzada

[Nueva ficha técnica](docs/RUNTIME30_CROSS_LAYER_GRAMMATICAL_RELATIONS_2026-12-04.md). La API \`processLanguageDocument\` integra perfiles que cruzan UPOS morfológico con dependencias sintácticas exactas, preservando ambigüedades y absteniéndose cuando faltan recursos aprobados. Implementación commit \`f2cdaf7ee1e5afbe2e72b51929f4550b900cc64a\`; CI Área 1 #47458743871: 2.129/2.129 PASS y matriz Ubuntu/macOS/Windows success. El test end-to-end de dos paquetes verificados está añadido y pendiente de CI.

## RUNTIME-30 — relaciones gramaticales y rasgos explícitos (2026-12-05)

Ficha técnica actualizada: docs/RUNTIME30_CROSS_LAYER_GRAMMATICAL_RELATIONS_2026-12-04.md. La API processLanguageDocument expone grammaticalRelationProfiles; cruza UPOS, dependencias y rasgos UD FEATS explícitos de nsubj, amod y det. Se abstiene cuando falta evidencia y no penaliza rasgos no marcados.

- Commits: 18745ea3b61febbf9785c15b5d8b4e540ad196bb (feature) y 6241c1c84690803a7eff88f0b0d6bc002c25bdf7 (semántica de rasgo no marcado).
- Área 1 #47461955295: 2.142/2.142 PASS, build, benchmark, auditoría de paquetes propios y muestras originales PASS.
- Matriz Node.js 26: Ubuntu/macOS/Windows 3/3 SUCCESS.
- Integración E2E de paquetes verificados: test de 30/30 idiomas base PASS.
- Regresiones/política #47461955347: 151/151 + 16/16 PASS.
- El guard CI reference-only se corrigió en 42928eef3a64eee2602ee541c4b16a6f1e7c96a7; CI #47462197063 estaba pendiente al actualizar esta ficha.

## RUNTIME-30 — cláusulas, conectores y procedencia preservados (2026-12-05)

La API processLanguageDocument expone ahora clauseEvidence en grammaticalRelationProfiles. Conserva relación/construcción anotadas, roles y spans UTF-16 de cláusula, conector y procedencia revisada; vuelve a verificar texto y offsets y rechaza spans cruzados o alterados.

- Commits: e73ef4b58bd3d4609dff2055132a863e1e449f98 y fix 6331ccc7cbd627bd395b29f01b8ef6dc17326b28.
- Runtime schema 1.5.0 / engine 0.6.23; perfil morfosintáctico schema 1.2.0 / engine 0.3.0.
- Área 1 #47462867490: 2.145/2.145 PASS, 0 fallos; benchmark, auditoría 30 paquetes propios y verificación de muestras originales PASS.
- Node.js 26 Ubuntu/macOS/Windows 3/3 SUCCESS.
- Tests 760–761, 769–770 de cláusulas/conectores y E2E 30 idiomas: PASS.
- Guard reference-only #47462867680: SUCCESS, adquisición externa no invocada.
- Cross-area #47462867501: builds 1/2/3 y pasos de recursos/datos en 30 idiomas PASS; suites finales todavía en ejecución al actualizar este índice.

## RUNTIME-30 — arcos de dependencia alineados a cláusulas (2026-12-05)

La API processLanguageDocument expone dependencyAlignment dentro de clauseEvidence. Los arcos se clasifican geométricamente como misma cláusula, cruce de límite, raíz, solapamiento parcial o fuera de cláusulas anotadas. Los arcos/etiquetas no se generan ni reescriben; un token que invade parcialmente un límite fuerza perfil parcial.

- Runtime schema 1.6.0 / engine 0.6.24; perfil morfosintáctico schema 1.3.0 / engine 0.4.0.
- Área 1 #47464052607: 2.146/2.146 PASS; Ubuntu/macOS/Windows 3/3 SUCCESS; benchmarks/auditorías PASS.
- Pruebas 760–762 y 769–771 PASS; prueba E2E conserva el arco advcl que cruza cláusula subordinada/principal.
- Área 3 #47464355552 SUCCESS con evaluadores LitBank/StorySparkQA bloqueados y registros históricos en cuarentena.
- Área 2→3 #47464355519 SUCCESS con suites e integración productor-consumidor.
- Cross-area global #47464355540 pendiente.


## RUNTIME-30 — guard de índices para alineación de cláusulas

- Commit `b7653fedfd697568c39111c495a83bd1312fcc09`: protege el acceso indexado a los spans de cláusula cuando `noUncheckedIndexedAccess` está activo.
- Área 1 #47464052607: build y suite **2.146/2.146 PASS**; Node.js 26 Ubuntu/macOS/Windows **3/3 SUCCESS**.
- Regresión sintética #47464052567: **151/151 PASS**; política reference-only #47464052526: **16/16 PASS** y suite Área 1 **2.146/2.146**.
- Ninguna adquisición ni entrenamiento externo. Aceptación humana de los 30 idiomas sigue pendiente.

## RUNTIME-30 — alineación de conectores con tokens (2026-12-05)

La evidencia de conector incluye IDs de tokens y estado de alineación exacta, multi-token, parcial, exterior o ausente. Los spans que cortan una palabra producen perfil parcial y warning; no se reescribe el texto. Schema runtime 1.8.0 / 0.6.26; perfil 1.5.0 / 0.5.0. La CI de este cambio está pendiente.


 
## RUNTIME-30 — conectores coordinantes entre cláusulas

- `reconcileLanguageMorphosyntax` informa `between-clauses` cuando un conector ocupa el espacio entre dos spans anotados; `connectorClauseIndexes` devuelve las dos cláusulas vecinas en orden de texto.
- Commit de código `e94d2fb02a547814a8ad73f3cdd8fe459cc009e0`; actualización de versiones esperadas en test `77fc30e1183a033f83a48ee925ea2c8b3d010032`.
- Perfil morfosintáctico schema 1.5.0 / engine 0.6.0; runtime engine 0.6.26.
- Regresión directa test 764: PASS.
- Área 1 #47465467247: **2.149/2.149 PASS**; Node.js 26 Ubuntu/macOS/Windows 3/3; benchmarks y auditorías PASS.
- Guardas sintéticas/política #47465467225: 151/151 + 16/16 PASS. Reference-only #47465467218: 2.149/2.149 + 16/16 PASS.
- Integración global #47465467257: SUCCESS; suites 1/2/3 **2.149/2.149, 1.292/1.292 y 2.718/2.718**; integración cruzada **31/31**.
- Ninguna adquisición o entrenamiento externo. Sin validación gold humana independiente todavía.

## RUNTIME-30 — reconciliación documental de permisos (2026-12-05)

- En ese corte del 2026-12-05 se corrigieron `1/README.md` y este índice para reflejar la restricción `reference-only` que entonces se aplicaba a RUNTIME-30. Esa restricción general quedó supersedida el 2026-12-06 por la autorización transversal de `PROJECT_PERMISSIONS.md`; los pipelines específicos de entrenamiento RUNTIME-30 mantienen su allowlist cerrada y sus guards técnicos.
- Commits: `7d2035e1854e5840122f53db15437a0b921800a8` (README), `25b689a4a738a8a68ac7d998c74dca64a417ac8e` (índice).
- No se adquirieron ni procesaron datos externos. La corrección es documental; CI pendiente.

## RUNTIME-30 — CI posterior a la reconciliación de permisos (2026-12-05)

- Workflow [#47479035717](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47479035717), commit `a5badbe340e6c8417e25d554c00e2da6d7c28e70`: type-check/build, pruebas sintéticas propias, parseo de entrypoints heredados y verificación de hard-stops completados con `success`.
- No ejecutó adquisición, procesamiento ni entrenamiento de corpus externo. Este resultado valida la suite de RUNTIME-30 para ese HEAD; no constituye aceptación gold.

## RUNTIME-30 — incremento de integridad y rendimiento (2026-12-05)

- `language-semantic-context.ts` reemplaza la búsqueda lineal de solapamientos entre ocurrencias ya aceptadas por una máscara de unidades UTF-16 ocupadas. Se conserva la prioridad de superficies más largas y se evita volver a recorrer todas las coincidencias previas por cada candidato. Regresión: superficie `bank account` prevalece sobre `bank` sin duplicar spans. Commits: `fd8fe4e7`, `4a26b274`. CI del HEAD final pendiente.


## Evidencia operativa actualizada — 2026-12-07

- [Informe de entrenamiento real y avance paralelo](docs/RUNTIME30_ENTRENAMIENTO_REAL_Y_COBERTURA_2026-12-07.md): ejecución privada #47738179735, métricas de los tres motores, límites de persistencia y pendientes.
- [Cobertura del vocabulario neuronal por idioma](docs/RUNTIME30_NEURAL_VOCABULARY_COVERAGE.md): medición detallada del vocabulario 4.096 y seguimiento de la ampliación a 8.192.
