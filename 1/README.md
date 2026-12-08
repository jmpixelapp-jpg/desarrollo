## Corte operativo verificado — 2026-12-07

El workflow [#47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866) adquirió y validó las 141 entradas de la tanda anterior, con 30/30 idiomas base, y completó el entrenamiento estadístico, neuronal propio y preentrenamiento especialista. La allowlist actual de esta rama contiene 144 entradas: 102 archivos CC0/PD, 31 Common Voice CC0, 10 Gutenberg y 1 escaneo indonesio. Las obras #74475, #62916 y #12844 están registradas; #74475 ya se adquirió/verificó en CI #47948157443. Las dos nuevas obras rumana/noruega están pendientes de verificación CI y las tres entradas recientes siguen pendientes de entrar en el próximo entrenamiento. Resultados y límites: [auditoría técnica detallada](docs/RUNTIME30_ARQUITECTURA_TRES_MOTORES.md#auditoría-de-ejecución-verificable--2026-12-07-workflow-47754018866).

**Límites que siguen abiertos:** el modelo neuronal se entrenó por idioma base, no por separado en las 97 variantes; la prueba de routing de 97 etiquetas solo verifica fallback. Las nueve capas del especialista fueron preentrenadas distribucionalmente, pero las nueve devolvieron `unavailable` en la comprobación de runtime para las 30 lenguas. La retención privada de checkpoints no se completó: los tres secretos de almacenamiento estaban vacíos y los artefactos temporales se eliminaron. No declarar comprensión profunda, evaluación IA completa ni persistencia de pesos hasta cerrar esas brechas.

---

## Arquitectura integrada y permisos de los tres motores — 2026-12-06

RUNTIME-30 se desarrolla como cuatro frentes simultáneos: (A) motor estadístico, (B) motor neuronal multilingüe propio, (C) motor lingüístico especializado e (D) integración/evaluación IA. El registro canónico de esta rama contiene **142 obras/recursos en 30 idiomas base** (102 archivos CC0/PD, 31 Common Voice y 8 Project Gutenberg, más 1 escaneo indonesio). La última ejecución acreditada #47754018866 entrenó con las 141 entradas anteriores; la nueva obra portuguesa DATA-185 aún no se ha adquirido ni entrenado. La autorización `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06` permite entrenamiento estadístico y neuronal privado con las entradas individualmente verificadas del registro; esta tanda no añadió ni modificó fuentes. No se permiten modelos, pesos, código ni APIs neuronales de terceros. El entrenamiento real de la arquitectura neuronal v0.4.0 y el preentrenamiento estadístico/especialista están acreditados por [workflow #47634270675](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634270675); los checkpoints de esa ejecución fueron temporales y se eliminaron al finalizar, por lo que la retención privada persistente sigue pendiente de verificación. Documentos normativos: [autorización neuronal](docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md), [arquitectura y plan técnico](docs/RUNTIME30_ARQUITECTURA_TRES_MOTORES.md), [política de corpus](docs/EXTERNAL_CORPUS_TRAINING_POLICY.md), [permisos generales](../PROJECT_PERMISSIONS.md).

---

## Directiva vigente — 2026-12-06: evaluación por IA

El propietario decidió que no habrá validación humana externa obligatoria. El asistente asume la evaluación lingüística interna de las cinco capas para los 30 idiomas y 97 variantes, con revisión adversarial, correcciones, regresiones y documentación de resultados. Los antiguos contadores 0/30 y 0/97 describen aceptación humana/gold histórica y no deben usarse como progreso de evaluación IA. La medición AI-evaluated está pendiente de ejecución documentada por idioma, variante y capa. Existe deuda técnica en loaders/manifiestos que aún exigen referencias de dos revisores humanos; debe migrarse a procedencia `ai-reviewed` antes de activar recursos por esta ruta. Véase [política canónica](docs/RUNTIME30_AI_EVALUATION_POLICY.md).

---

> **POLÍTICA VIGENTE RUNTIME-30 — 2026-12-06:** no se requiere validación humana externa. El asistente asume la evaluación lingüística interna por IA, revisión adversarial, corrección y regresiones. Los contadores históricos `0/30` y `0/97` se referían a aceptación humana y no representan el progreso de evaluación IA. El estado AI-evaluated debe medirse y documentarse por idioma, variante y capa. Véase [política de evaluación IA](docs/RUNTIME30_AI_EVALUATION_POLICY.md). Las autorizaciones de corpus se rigen por los permisos específicos vigentes y por la allowlist canónica versionada (141 entradas en el corte del 2026-12-07); no se amplió ni modificó ese registro en esta tanda.

---

## 2026-12-06 — correcciones de trazabilidad sintáctica y determinismo pragmático

- Sintaxis: el resultado de una oración sin coincidencia ya no declara falsamente que se usó una plantilla de dependencias; ahora informa `unmatched-no-reviewed-template`.
- Pragmática: los candidatos empatados se ordenan mediante comparación ordinal UTF-16, sin depender del locale del sistema operativo.
- Semántica y pragmática: se mantiene la regla de que solo lecturas que alcanzan su mínimo de evidencia compiten por el margen; las contraevidencias siguen reduciendo la puntuación de candidatos elegibles.
- Regresiones nuevas: método sintáctico sin coincidencia y orden determinista Unicode de candidatos pragmáticos.
- CI específica de política y regresiones: [#47608158035](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47608158035) SUCCESS; build/type-check y **349/349 pruebas PASS**, con **9/9** controles de autorización/licencia.
- La suite general de Área 1 [#47608158048](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47608158048) estaba en ejecución al registrar esta nota; no se anticipa su resultado.
- El registro canónico consultado en el corte actual contiene 141 entradas distribuidas en 30 idiomas base; cada obra/recurso debe superar su verificación individual CC0 1.0 o dominio público y conservar procedencia, jurisdicción, versión y hashes. La autorización vigente cubre entrenamiento estadístico y neuronal privado con las entradas aprobadas. Esta tanda no amplió ni modificó el registro. Universal Dependencies no se incorpora por el mero nombre de la colección: sus treebanks tienen licencias individuales y la colección no es uniformemente CC0; las licencias no permitidas siguen excluidas.
- Estos cambios corrigen trazabilidad y reproducibilidad; no convierten las capas de morfología/sintaxis en un parser general ni elevan la aceptación lingüística. Gold continúa en **0/30 idiomas y 0/97 variantes**.

---

## 2026-12-05 — RUNTIME-30: ampliación sintáctica y ventanas de contexto\n\n- Runtime documental: schema **1.14.0**, engine **0.6.41**; sintaxis: schema **1.1.0**, engine **0.4.0**.\n- Se conectó la evidencia morfológica verificada con las plantillas sintácticas revisadas para reutilizar estructuras solo cuando la secuencia de lemas/UPOS y las fronteras de puntuación coinciden.\n- Las lecturas morfológicas alternativas permanecen visibles y mantienen la oración en estado `ambiguous`; no se fuerzan decisiones.\n- La desambiguación contextual y la pragmática usan la oración objetivo y sus vecinas inmediatas, evitando señales remotas de otros pasajes.\n- CI focal [#47517467423](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47517467423): build/type-check, **346/346 pruebas** y **9/9 controles de política/licencia PASS**.\n- La matriz multiplataforma completa aún no se acredita: una ejecución posterior se canceló antes de cerrar Windows y la suite extensa.\n- Alcance pendiente: parser general, cobertura profunda real por idioma/variante, datos semánticos/pragmáticos aprobados y revisión independiente. Gold sigue en **0/30 idiomas y 0/97 variantes**.\n\n---\n## 2026-12-05 — Segundo entrenamiento real autorizado RUNTIME-30 completado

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

## RUNTIME-30 — cobertura transparente de corpus y entrenamiento ampliado (2026-12-05)

- CI focalizada más reciente: [#47505525988](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47505525988), **325/325 pruebas PASS**, 9/9 guardas de licencia/política PASS, build/type-check PASS.
- El arnés de literatura autorizada separa por locale las oraciones, protege los límites de grafema Unicode y comprueba reconstrucción exacta. Su reporte separa morfología, sintaxis, relaciones gramaticales, significado contextual, relaciones semánticas, reconciliación de ambigüedad, modismos/pragmática y notas culturales; las salidas ausentes/malformadas se contabilizan como desconocidas, nunca como ejecución.
- La ejecución automática de entrenamiento aumenta la muestra máxima a 6.000 puntos de código por idioma (hasta 180.000 en total, 75% entrenamiento y 25% holdout interno). Continúa limitado a perfil privado estadístico Unicode n-grama 1–3. Un único workflow adquiere automáticamente; el flujo duplicado es manual y la ejecución activa ya no se cancela al recibir nuevos commits.
- Ejecución ampliada [#47505584940](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47505584940) en cola. El primer entrenamiento autorizado [#47502984183](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47502984183) sigue confirmado: 30/30 idiomas.
- Aceptación gold: **0/30 idiomas y 0/97 variantes**.

---

## Actualización de ejecución de corpus — 2026-12-05

- El segundo entrenamiento autorizado [#47504934508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504934508) pasó los pasos previos (herramientas, dependencias, build/type-check y allowlist) y llegó a la adquisición/entrenamiento/verificación del perfil en runtime. La limpieza privada seguía pendiente al último control; no se registra como segundo entrenamiento completado.
- El arnés de evaluación por oraciones/grafemas y las métricas por componente pasó [323/323 pruebas](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504937803), 9/9 guardas y build/type-check.

---

## RUNTIME-30 — arnés de corpus real y diagnóstico independiente de capas (2026-12-05)

- Las muestras de las fuentes exactas autorizadas se cortan ahora por límites de oración del locale; las oraciones largas usan límites de grafema Unicode. El runner exige reconstrucción exacta y límite de 12.000 puntos de código por fragmento.
- El reporte separa ocho componentes: morfología, sintaxis, relaciones gramaticales, significado contextual, relaciones semánticas, reconciliación de ambigüedad, modismos/pragmática y notas culturales. Las ausencias de paquetes revisados se muestran como no ejecutadas, no como aprobadas.
- [CI focalizada #47504937803](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504937803): 323/323 pruebas PASS; 9/9 controles de política/licencia PASS; build y type-check PASS.
- Cambios en commits 5ee5686, 1f7bbed, f9a2881, 0436e15, 37f9df8 y 7a2bf4a.
- Estas mejoras pertenecen al arnés de evaluación con texto real y a su observabilidad; no son entrenamiento de un parser o modelo semántico. El perfil estadístico de literatura previamente entrenado (30/30) sigue siendo solo un perfil privado Unicode n-grama 1–3.
- La repetición de entrenamiento #47504934508 aún estaba en compilación/validación de allowlist; no se contabiliza como completa. Aceptación gold/independiente: **0/30 idiomas y 0/97 variantes**.

---

## RUNTIME-30 — reconciliación ligada al bloque fuente (2026-12-05)

- Runtime documental: 0.6.37. Reconciliación lingüística: 0.4.0.
- El runtime suministra al reconciliador el bloque original y su offset UTF-16 cuando cabe en los límites de contexto.
- La conciliación comprueba que cada evidencia positiva/contradictoria de significado contextual y pragmática corresponda al texto exacto citado tras Unicode Full Case Folding, y rechaza pistas adulteradas o ventanas desalineadas.
- Regresión focalizada RUNTIME-30 más consistencia documental: **310/310 PASS**, 0 fallos; controles de política **9/9 PASS**; build/type-check PASS en [run 47504128797](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504128797). Matriz Node.js 26 Windows/Ubuntu/macOS: **3/3 SUCCESS** en run 47503713196.
- La suite extensa de Área 1 registró 2.289/2.290 en run 47503713196; el único fallo fue la expectativa del encabezado operativo de ESTADO_Y_PROGRESO.md. El encabezado se restauró y la prueba documental específica pasó en la ejecución focalizada 47504128797. No se atribuye un nuevo total a la suite extensa completa hasta repetirla.
- No aumenta aceptación gold: 0/30 idiomas y 0/97 variantes.

---

> **PAPEL EN COMPRENSIÓN-30:** esta área entrega texto y estructura fiables —documentos completos, capítulos, escenas, bloques, offsets y metadatos de idioma/variante— para que Área 3 pueda razonar sobre escritos completos. El objetivo funcional vinculante está en [3/OBJETIVO_FUNCIONAL_COMPRENSION_30.md](../3/OBJETIVO_FUNCIONAL_COMPRENSION_30.md). RUNTIME-30 desarrolla su parte simultáneamente; no debe confundirse el procesamiento estructural con comprensión narrativa.

[política vinculante de desarrollo paralelo](../DESARROLLO_PARALELO_3_AREAS.md) · Las tres áreas trabajan simultáneamente; los gates no bloquean trabajo independiente.

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Ninguna espera el cierre/gate de otra para desarrollar tareas independientes. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, nunca el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Las instrucciones históricas incompatibles quedan sustituidas. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

> **REGLA OPERATIVA VIGENTE — 2026-12-04:** RUNTIME-30 (Carpeta 1), DATA-30 (Carpeta 2) y COMPRENSIÓN-30 (Carpeta 3) se desarrollan simultáneamente. Ninguna área espera el cierre de otra para implementar, probar, documentar, preparar datos o evaluar tareas independientes. Los gates son criterios separados de aceptación, no fases de autorización. Las dependencias técnicas reales condicionan únicamente la integración que las necesita; mientras tanto se continúa el resto del trabajo. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

# RUNTIME-30 0.6.18 — motor documental Unicode y estado multilingüe — 4 de diciembre de 2026

> **Permiso vigente de material externo — RUNTIME-30:** `OWNER-CC0-PD-TRAINING-2026-12-05`. Se autoriza entrenar un perfil estadístico privado con las 30 fuentes exactas en `data/external-corpus/authorized-literature-sources-v1.json` (27 obras CC0/dominio público verificadas, dos obras Project Gutenberg y un escaneo indonesio de 1918). El perfil usa n-gramas Unicode con claves SHA-256 y se verifica dentro del runtime. No es modelo neuronal ni comprensión lingüística completa. Texto fuente solo en memoria/temporales privados, nunca en Git o logs. El repositorio es público, por lo que CI no sube perfiles ni informes como artefactos: los elimina al acabar el runner. Tatoeba, Common Voice, UD y fuentes fuera de la allowlist siguen bloqueados. Autoridad: [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md) y [AGENTS.md](../AGENTS.md).

> **Alcance de los pipelines:** la adquisición y validación temporal se ejecuta mediante `scripts/acquire-train-approved-literature-runtime30.mjs`; el entrenamiento dedicado se ejecuta mediante `scripts/train-approved-literature-runtime30.mjs` y `npm run train:approved-literature-runtime30`. Ambos aceptan solo las 30 fuentes verificadas de la allowlist. Los perfiles derivados se generan y validan en un runner privado temporal, sin subirlos a este repositorio público. Tatoeba, Common Voice, CLDR, Universal Dependencies, LitBank, StorySparkQA y adaptadores no incluidos siguen bloqueados. Los comandos históricos descritos más adelante no amplían el permiso actual.

El adaptador `processLanguageDocumentWithApprovedLexiconPackages` (schema **1.0.0**) conecta la carga verificada de léxicos propios con la ejecución documental, por variante exacta y con degradación parcial explícita. El punto de entrada público `processLanguageDocument` está en la versión **0.6.18**; el segmentador está en **0.4.12** (schema **1.1.0**) y el adaptador de documento canónico en **0.2.7** (schema **1.1.0**). `processLanguageDocumentBatch` usa el schema **1.2.0**, expone cobertura léxica agregada por idioma y ofrece `coveragePolicy: "all-30-base-languages-exactly-once"` para exigir una ejecución por cada lengua base. Esa puerta verifica cobertura técnica, no calidad lingüística gold. La comparación de claves usa **Unicode Full Case Folding 18.0.0** propio después de normalización canónica NFC. El código, la normalización Unicode y el runtime propio siguen siendo parte del desarrollo; los antiguos perfiles UD de cinco variantes mencionados en registros previos son artefactos temporales históricos y no se conservan ni se usan como recursos del producto. El texto que procesa el runtime propio conserva su grafía y sus offsets UTF-16.



**Validación RUNTIME-30 1.0.0:** [Área 1 CI #47439629467](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439629467) aprobó build/type-check, **2.096/2.096 pruebas**, benchmarks y auditorías; Node.js 26 Linux, Windows y macOS **316/316** cada uno. La integración transversal [#47439817538](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439817538) tuvo sus pasos de build, suites de Áreas 1/2/3 (**2.096/2.096**, **1.235/1.235**, **2.661/2.661**) y contratos reales (**23/23**) en `success`, aunque el workflow se marcó `cancelled` por concurrencia al finalizar. El detalle y los pendientes están en el [estado maestro](ESTADO_FASE_1_30_IDIOMAS.md).

**Rendimiento del adaptador:** se añadió un benchmark sintético de tres tamaños al comando `npm run bench`. La línea base CI mide un coste de 1,985×–2,244× sobre una pasada directa; la siguiente optimización prioritaria es reducir el preflight duplicado sin alterar las barreras de revisión ni de integridad. Resultados completos en [estado y plan de RUNTIME-30](ESTADO_FASE_1_30_IDIOMAS.md).

**Regresión real de los 30 paquetes léxicos:** la suite ejecuta el adaptador con cada manifiesto y verifica que todos los recursos aún pendientes queden bloqueados, sin filtrar entradas al runtime (`loadedEntryCount: 0`). El guard pasó en CI de Área 1, commit `d6548ef`; no implica aprobación nativa ni léxicos activos. Ver [especificación y límites](docs/APPROVED_LEXICON_PACKAGE_RUNTIME.md).

**Estado y próximos pasos:** el registro maestro de avances, resultados de CI, límites y tareas priorizadas está en [ESTADO_FASE_1_30_IDIOMAS.md](ESTADO_FASE_1_30_IDIOMAS.md). La regla permanente para actualizarlo después de cada tanda está en [PROGRESS_RECORDING_STANDARD.md](docs/PROGRESS_RECORDING_STANDARD.md).

**Registro histórico — no ejecutar ni reutilizar:** la adquisición UD reportada por el workflow [#47252750307](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47252750307) ocurrió bajo instrucciones anteriores. Sus cifras (19.346 oraciones y perfiles temporales) describen esa ejecución antigua; los archivos vivieron solo en el runner, no forman parte de la biblioteca propia y no habilitan ninguna nueva descarga, importación, entrenamiento o integración. La ficha [UD_WORD_SEGMENTATION_PRIVATE_ACQUISITION.md](docs/UD_WORD_SEGMENTATION_PRIVATE_ACQUISITION.md) está marcada como histórica/supersedida.

**Validación técnica histórica:** el workflow [#47251882792](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47251882792) comprobó una versión anterior del runtime. La CI Common Voice [#47252185716](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47252185716) probó anteriormente código de importación con fixtures; no autoriza su uso actual ni la importación de material real. Las validaciones vigentes incluyen build, runtime propio y guards estrictos de licencia/procedencia. La política reference-only fue una restricción histórica de RUNTIME-30 y quedó supersedida como prohibición general el 6 de diciembre de 2026 por la autorización transversal de PROJECT_PERMISSIONS.md. Las 30 fuentes exactas siguen siendo la allowlist de los pipelines específicos de entrenamiento estadístico y neuronal privado de RUNTIME-30; esa limitación no restringe el uso de otras fuentes admitidas por DATA-30 ni COMPRENSIÓN-30.

El perfil n-grama es evidencia ortográfica no calibrada; no asigna idioma. Para chino, japonés, tailandés y vietnamita, el segmentador conserva `partial` cuando no existe léxico propio aprobado para la variante. Las muestras sintéticas y cualquier prueba con literatura real no anotada no equivalen a revisión lingüística nativa/gold. El estado de aceptación integral continúa en 0/30 idiomas y 0/97 variantes.


**Separadores numéricos regionales (LNG-004):** la política de puntuación incorpora candidatos propios para seis variantes exactas (`de-CH`, `de-AT`, `es-419`, `fr-CA`, `it-CH`, `pt-PT`). Los spans y la herencia de los demás locales se prueban; siguen siendo reglas candidatas, no revisiones nativas ni cobertura regional completa. Referencia y alcance: [LNG-004](docs/LNG_004_REGIONAL_NUMERIC_PUNCTUATION_CANDIDATES_2026-12-04.md).

**Revisión humana de segmentación por variante:** el kit auditable cubre 194 muestras originales sintéticas, 97 variantes y 388 espacios de revisión; el informe ahora resume recepción, pendientes y adjudicación por cada idioma/variante. Ninguna revisión equivale automáticamente a gold. Guía: [WORD_SEGMENTATION_REVIEW_INTAKE.md](docs/WORD_SEGMENTATION_REVIEW_INTAKE.md). Verificador: `npm run verify:word-segmentation-review-intake --prefix 1`.

**Recepción de revisión léxica de los 30 idiomas:** se añadió una herramienta que lee los 30 paquetes propios, verifica SHA-256 del recurso y de cada línea JSONL, y prepara dos revisiones independientes por entrada (2.880 espacios para las 1.440 entradas actualmente pendientes). Los consensos y adjudicaciones quedan pendientes de aceptación explícita: la herramienta no modifica manifiestos, no activa borradores ni integra recursos en producción. Guía: [LEXICON_REVIEW_INTAKE.md](docs/LEXICON_REVIEW_INTAKE.md). Comandos: `npm run create:lexicon-review-kit --prefix 1`, `npm run audit:lexicon-reviews --prefix 1` y `npm run verify:lexicon-review-intake --prefix 1`.

**Recepción de revisión ortográfica de los 30 idiomas:** el kit nuevo valida los seis tipos de muestra Unicode por variante, los puntos de código y los hashes de 180 muestras base pendientes; prepara 360 espacios de revisión independientes. Las respuestas, correcciones propuestas y adjudicaciones no modifican el recurso ni lo aprueban automáticamente. Guía: [ORTHOGRAPHY_REVIEW_INTAKE.md](docs/ORTHOGRAPHY_REVIEW_INTAKE.md). Comandos: `npm run create:orthography-review-kit --prefix 1`, `npm run audit:orthography-reviews --prefix 1` y `npm run verify:orthography-review-intake --prefix 1`.

**Recepción dual para puntuación y tipografía:** se separan dos revisiones lingüísticas independientes de dos confirmaciones formales de derechos por muestra. La cola base actual cubre 180 muestras y 720 comprobaciones (360 lingüísticas + 360 de derechos). Ningún consenso modifica el estado ni aprueba automáticamente los recursos. Guía: [PUNCTUATION_REVIEW_INTAKE.md](docs/PUNCTUATION_REVIEW_INTAKE.md). Comandos: `npm run create:punctuation-review-kit --prefix 1`, `npm run audit:punctuation-reviews --prefix 1` y `npm run verify:punctuation-review-intake --prefix 1`.

El segmentador de palabras actual (motor 0.4.7) genera claves léxicas mediante **Unicode Full Case Folding 18.0.0 propio del proyecto**, después de normalización canónica NFC. Aplica los mapeos Turkic específicos a turco (tr) y mantiene intactos el texto fuente, la grafía original y los offsets UTF-16. La comparación léxica ya no depende de toLocaleLowerCase, ICU ni CLDR del host.

Las regresiones verifican la equivalencia de ß y ss en ambas direcciones, expansiones de ligaduras, equivalencia canónica, I/ı e İ/i en turco, sigma griega, rechazo de lemas duplicados y muestras con léxico de prueba para los 30 idiomas sin Intl.Segmenter. Esas muestras sintéticas comprueban la ruta técnica, **no** equivalen a vocabularios completos, gold lingüístico ni aceptación por hablantes nativos.

El perfil n-grama aporta evidencia ortográfica opcional y verificable; no asigna idioma ni demuestra comprensión semántica. Cuando no hay evidencia suficiente, la etiqueta se conserva como und. La cobertura funcional de estas rutas tampoco certifica por sí sola paridad de toda la aplicación entre Node, navegador, Android WebView y Electron; esa matriz debe pasar sus pruebas específicas.

Área 1 [workflow #47201617927](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47201617927): **2.097/2.097 pruebas PASS**, type-check/build, auditoría de paquetes, muestras y preflight: success. Integración [workflow #47201618145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47201618145): Área 1 **2.097/2.097**, Área 2 **1.167/1.167**, Área 3 **2.453/2.453**, integración real **23/23**; total **5.740/5.740 PASS**, cero fallos. Los pasos live de adquisición Tatoeba/Common Voice se omitieron; no se incorporaron corpus ni se entrenaron modelos nuevos.

---

# LNG-003B — evidencia estadística opcional de perfiles n-grama — 3 de diciembre de 2026

Se exportaron `scoreCharacterNgramProfileEvidence` y `scoreCharacterNgramProfileJsonEvidence`, operaciones opcionales para puntuar bloques contra perfiles privados de caracteres con SHA-256 verificado. La variante JSON valida primero el digest del contenido exacto y rechaza artefactos alterados o no canónicos. Las salidas son log-verosimilitudes ortográficas, nunca probabilidades ni asignación de idioma; los perfiles incompletos devuelven `partial` y la etiqueta oficial sigue en `und`. No se ejecutan dentro de cada edición ni guardan texto fuente. La API conserva la procedencia Node/ICU/Unicode del entrenamiento y declara la falta de paridad certificada entre hosts. Ficha: [CHARACTER_NGRAM_PROFILE_EVIDENCE.md](docs/CHARACTER_NGRAM_PROFILE_EVIDENCE.md).

Área 1 [workflow #47200058154](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47200058154): **2.092/2.092 pruebas PASS**, type-check/build y auditorías aprobadas. Integración transversal [workflow #47200058169](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47200058169): Área 1 **2.092/2.092**, Área 2 **1.160/1.160**, Área 3 **2.436/2.436**, integración real **23/23**; total **5.711/5.711 PASS**, cero fallos. Los pasos live de adquisición externa se omitieron; no se incorporaron nuevos corpus ni se entrenó un nuevo modelo en esta ejecución.

---

# Actualización RUNTIME-30 0.6.1 — presupuesto de análisis end-to-end hasta 1 MiB — 3 de diciembre de 2026

El máximo configurable por bloque del runtime se alinea a 1 MiB en el perfil Unicode, los indicios lingüísticos y la puntuación; el valor predeterminado permanece en 256 KiB. Los adaptadores de importación canónica de texto/PDF conservan su límite independiente de 256 KiB por bloque o página. Regresión pública con un bloque de 256 KiB + 1 UTF-16: las tres granularidades y todos los perfiles completan, preservan los offsets y reconstruyen literalmente. Área 1: [workflow #47197237256](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47197237256), **2.080/2.080 pruebas PASS**, type-check/build y auditoría de paquetes/muestras: success. Integración transversal: [workflow #47197237203](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47197237203), Área 1 **2.080/2.080**, Área 2 **1.160/1.160**, Área 3 **2.434/2.434** e integración real **23/23**; total **5.697/5.697 PASS**, cero fallos.

---

# Actualización RUNTIME-30 — documentos mixtos de 30 idiomas y léxico por variante — 3 de diciembre de 2026

La API pública `processLanguageDocument` ahora acepta `blockLanguageOverrides` para declarar el locale de cada bloque terminal, heredando el `languageTag` principal en los bloques no modificados. Los perfiles de escritura/dirección y puntuación se ejecutan con el locale del bloque; grafemas, palabras y oraciones conservan rangos UTF-16 absolutos y la fuente exacta. Los tipos de entrada/salida están exportados desde `src/index.ts`.

Los léxicos aprobados se agrupan por variante exacta y solo se aplican a los bloques que declaran ese locale. Las regresiones cubren inglés/árabe/francés, los 30 idiomas base en un solo documento y aislamiento de léxicos `en-US` / `zh-Hans`. Área 1: [workflow #47195986696](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47195986696), **2.079/2.079 pruebas PASS**, type-check/build y auditoría de paquetes/muestras: success. Integración transversal: [workflow #47195986440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47195986440), Área 1 **2.079/2.079**, Área 2 **1.160/1.160**, Área 3 **2.434/2.434**, integración real **23/23**; total **5.696/5.696 PASS**, cero fallos. Los pasos live Tatoeba/Common Voice se omitieron; no se cuenta una nueva adquisición de corpus. La validación técnica no equivale a revisión nativa/gold ni cierra la aceptación lingüística integral (actualmente 0/30 bases y 0/97 variantes aceptadas integralmente).

---

# Actualización RUNTIME-30 — léxico revisado opcional para los 30 idiomas — 3 de diciembre de 2026

El léxico propio con revisión nativa atraviesa el adaptador canónico y la API pública `processLanguageDocument` para los 30 idiomas base. La coincidencia máxima evita subcadenas accidentales en lenguas con espacios; admite términos multisilábicos con espacios internos para vietnamita y secuencias sin espacios para CJK. Cada entrada exige dos revisores distintos, evidencia, fecha UTC, procedencia propia y variante exacta del documento. Las secuencias no cubiertas se conservan como `other` y se advierten; no se activan borradores pendientes automáticamente.

---

# Actualización RUNTIME-30 — reutilización del perfil Unicode por bloque — 3 de diciembre de 2026

El runtime ahora calcula el perfil Unicode de cada bloque una sola vez y reutiliza el mismo resultado al recopilar indicios lingüísticos, en vez de recorrer el texto dos veces. La reutilización interna valida proyecto, documento, revisión, bloque, offsets UTF-16, longitud y longitud total del documento; un perfil de otro bloque se rechaza. Se añadieron pruebas de equivalencia y de rechazo por desajuste de origen.

---

# Actualización RUNTIME-30 — extensión del léxico revisado a 30 idiomas — 3 de diciembre de 2026

El segmentador 0.4.2 permite inventarios aprobados para cualquier idioma base del catálogo. En idiomas con espacios reconoce tokens completos y no fragmentos accidentales; en vietnamita admite entradas con espacios internos, y en CJK mantiene coincidencia máxima sobre grafemas. El adaptador canónico y `processLanguageDocument` exigen variante exacta, dos revisores distintos, evidencia, fecha UTC y procedencia propia. Los términos no incluidos se conservan como `other` y generan advertencia.

---

# Actualización RUNTIME-30 — secuencias de puntuación terminal — 3 de diciembre de 2026

El motor propio de oraciones agrupa signos terminales adyacentes (`？！`, `……`) como una sola frontera en escrituras sin espacios, evitando separar incorrectamente los signos y desplazar el inicio de la oración siguiente. Se añadieron regresiones para chino, japonés y tailandés con comprobación de offsets UTF-16 tras un emoji. Versiones: segmentador 0.3.4; adaptador canónico/runtime público 0.2.1. CI aprobada: Área 1 [1.937/1.937 PASS](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47083320510); integración cruzada [success](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47083385744), con Área 2 1.110/1.110, Área 3 2.303/2.303 e integración real 23/23. Las tareas live de descarga Tatoeba/Common Voice fueron omitidas; no se sumaron registros reales al corpus. Detalle: [LANGUAGE_DOCUMENT_RUNTIME.md](docs/LANGUAGE_DOCUMENT_RUNTIME.md).

---

# Actualización de seguridad de informes y CLI de corpus — 3 de diciembre de 2026

DATA-147 ahora resuelve físicamente la carpeta de salida antes de leer el manifiesto y antes de publicar el informe. Bloquea symlinks que apunten desde una ruta aparentemente externa hacia carpetas versionadas, publica sin sobrescribir informes creados por otra ejecución y conserva permisos POSIX 0600. La adquisición Tatoeba y su auditor también rechazan flags/opciones repetidos.

- Área 1: [1.936/1.936 pruebas PASS](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47081845840), type-check/build, benchmarks, auditoría de 30 paquetes propios y muestras.
- Integración cruzada: [success](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47081845882), Área 1 1.936/1.936, Área 2 1.110/1.110, Área 3 2.303/2.303, integración real 23/23.
- Código: commits [2dbae70](https://github.com/jmpixelapp-jpg/desarrollo/commit/2dbae70e863a9ff07740fe044a373fd717194073) y [90fdf1e](https://github.com/jmpixelapp-jpg/desarrollo/commit/90fdf1e466359d3662443987494244ea5d7e9caa).

Las ejecuciones reales de adquisición Tatoeba y Common Voice se omitieron en estos workflows. Esta validación no descargó ni persistió nuevos corpus en el equipo del propietario; los fixtures y borradores sintéticos no se contabilizan como datos reales.

---
# Actualización de seguridad del top-up — 3 de diciembre de 2026

El modo -ReuseExistingTatoeba ahora valida el Tatoeba local antes de importar Common Voice. La preauditoría exige 30/30, resumen y SHA-256 coherentes; es de solo lectura y no crea carpetas de salida. Si falla, el lanzador se detiene sin importar TSV Common Voice.

- Windows: [workflow de forwarding y bloqueo ante preflight fallido](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47078528684) terminó success.
- Área 1: [1.936/1.936 pruebas PASS](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47081845840), incluye publicación concurrente del informe, preflight físico contra symlinks, auditorías 30/30 y benchmarks.
- Integración cruzada: [success](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47081845882), Área 1 **1.936/1.936**, Área 2 **1.110/1.110**, Área 3 **2.303/2.303**, integración real **23/23**.
- Guía: [DATA-160 — reutilización Tatoeba](docs/DATA_160_TATOEBA_REUSE_FOR_LOCAL_TOPUPS.md).

Esta prueba no descarga ni aumenta los corpus. Sigue siendo necesaria la ejecución local por el propietario con los mismos archivos privados y la misma raíz de salida.

---

# Actualización de implementación — 3 de diciembre de 2026

La comprobación de locales Common Voice ahora cubre importadores, auditoría, manifiesto maestro y lector streaming. Un paquete regional como pt-BR o ta-IN, o un registro sin ID oficial, se rechaza antes de formar parte del flujo de entrenamiento.

- Common Voice: [38/38 pruebas de importación/auditoría y 9/9 del lector](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47073617357), todo en success.
- Área 1: [1.930/1.930 pruebas PASS](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47073617274), type-check/build y benchmarks aprobados.
- Integración cruzada: [success](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47073617305), Área 1 **1.930/1.930**, Área 2 **1.110/1.110**, Área 3 **2.303/2.303**, contratos **23/23**.
- Evidencia y límites: [bitácora del cierre](DIRECTIVA_TRABAJO_REAL_Y_CIERRE_2026-12-03.md) y [estado RUNTIME-30](ESTADO_FASE_1_30_IDIOMAS.md).

Los datos usados en estas regresiones son fixtures sintéticos. No se afirma una nueva descarga Common Voice/Tatoeba ni persistencia en el equipo del propietario. La aceptación gold humana y la paridad Windows/Android/WebView/Electron siguen pendientes.

---

# Actualización de implementación — 3 de diciembre de 2026

Los últimos cambios funcionales en `main` endurecen el selector de idiomas del manifiesto Common Voice (rechazo de elementos vacíos), conservan importes con divisa inicial separada por espacio Unicode en LNG-004A 0.3.3 y amplían las pruebas unitarias y de la API pública. Evidencia y límites: [bitácora de trabajo real y cierre](DIRECTIVA_TRABAJO_REAL_Y_CIERRE_2026-12-03.md).

- Common Voice: [37/37 pruebas de importación, privacidad y procedencia + 7/7 del lector](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47072448699). Los importadores batch e individual verifican independientemente que el catálogo no sustituya un locale base exacto por una variante regional.
- Selector Common Voice y contratos de las tres áreas: [integración aprobada](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47071249274).
- Segmentador LNG-004A: Área 1 [1.926/1.926 pruebas aprobadas](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47072448845), incluida la prueba de `processLanguageDocument` con Urdu, Hindi y francés.
- Integración cruzada del segmentador y las pruebas actualizadas: [success](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47071557533): Área 1 **1.924/1.924**, Área 2 **1.110/1.110**, Área 3 **2.303/2.303** y contratos compartidos **23/23**.
- No se afirma nueva descarga/persistencia de corpus ni cierre lingüístico gold. Los perfiles siguen siendo estadísticos y la paridad de plataformas necesita validación específica.

---

## Historial de adquisición externa anterior a la política vigente

Los workflows DATA-155/156/157/158/159 y los perfiles Tatoeba/Common Voice descritos a continuación son **registros históricos de ejecuciones anteriores**. No constituyen autorización vigente para repetir descargas, importar corpus, entrenar perfiles ni incorporar materiales al producto. Los artefactos de las campañas live permanecieron en runners temporales; no se consideran un corpus persistente disponible para continuar.

- Tatoeba DATA-155: [workflow #47032338129](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47032338129) registró históricamente 115.414 filas en 30/30 idiomas y un perfil estadístico temporal. No repetir bajo la política actual.
- Common Voice DATA-156: catálogo histórico 410/410 con 27 coincidencias CC0; no se descargaron paquetes en ese registro.
- Top-up DATA-157, pruebas DATA-158 e integración DATA-159: las pruebas sintéticas y los dry-runs no equivalen a descargas reales ni autorizan reactivar la importación.
- CONTENIDO-30 base/regional: los borradores asistidos por IA son material del proyecto, pero siguen sujetos a revisión lingüística, de derechos y privacidad; no son corpus humano ni gold.

La política vigente está en [EXTERNAL_CORPUS_TRAINING_POLICY.md](docs/EXTERNAL_CORPUS_TRAINING_POLICY.md) y [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md). La autorización actual sí permite adquirir y usar para entrenamiento estadístico acotado las 30 fuentes exactas de `data/external-corpus/authorized-literature-sources-v1.json`. Las herramientas históricas de Tatoeba, Common Voice, Universal Dependencies y cualquier adaptador/fuente fuera de esa allowlist siguen bloqueadas; no confundir esos flujos antiguos con los scripts dedicados a la allowlist autorizada.

# Carpeta 1 — Ingesta y contenido lingüístico original para los 30 idiomas

## Evidencia de ejecución RUNTIME-30 — 2026-12-03

- API pública `processLanguageDocument` en `src/language-document-runtime.ts`: lectura TXT/Markdown, modelo canónico, perfil de escritura, puntuación candidata y segmentación de grafema/palabra/oración.
- CI Área 1 [#47039021382](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039021382): typecheck/build PASS; **1.852/1.852 pruebas PASS**; procesamiento de fixtures para 30/30 idiomas y 90 recorridos de segmentación.
- Políticas candidatas de puntuación: 30/30 lenguas base, con 10 pruebas focalizadas.
- Las fixtures son sintéticas; las reglas de palabra/oración continúan host-backed ICU/CLDR. RUNTIME-30 sigue abierto hasta cerrar reglas propias, variantes, análisis morfológico/sintáctico y paridad entre hosts.

Integración cruzada [#47039021369](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039021369): build de tres áreas, Área 1 1.852/1.852, Área 2 1.090/1.090, Área 3 2.303/2.303 e integración 23/23, todo success.\n\nVer [ficha del runtime](docs/LANGUAGE_DOCUMENT_RUNTIME.md) y [estado de Fase 1](ESTADO_FASE_1_30_IDIOMAS.md).

## Prioridad vigente restablecida: RUNTIME-30 — 2026-12-03

Por instrucción directa del propietario, el trabajo activo vuelve a **procesamiento funcional integrado de los 30 idiomas**. No confundir CONTENIDO-30, DATA-30 ni perfiles declarativos con RUNTIME-30.

Se añadió el punto de entrada público `processLanguageDocument(input)` en `src/language-document-runtime.ts`, que encadena lectura estricta de TXT/Markdown, estructura documental, modelo canónico, evidencia de escritura por bloque y segmentación de grafema/palabra/oración. Devuelve resultados estructurados con cobertura, offsets UTF-16 y límites de capacidad. Ficha: [LANGUAGE_DOCUMENT_RUNTIME.md](docs/LANGUAGE_DOCUMENT_RUNTIME.md).

**Límite explícito:** palabra/oración/grafema siguen usando `Intl.Segmenter` e ICU/CLDR del host. El runtime no implementa todavía reglas morfológicas, abreviaturas ni puntuación propias por idioma, detección automática, sintaxis ni bidi visual. La nueva API es avance de integración ejecutable, no cierre final de RUNTIME-30. Suite: `npm run verify:runtime-30-document`; CI en validación.


**Fase 1 · Prioridad máxima.** El objetivo es procesar realmente los 30 idiomas dentro del runtime principal.

## Punto de entrada

- [Índice operativo](INDICE_OPERATIVO.md)
- [Mandato de trabajo](INSTRUCCIONES_IA.md)
- [Plan y criterios de aceptación](RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md)
- [Arquitectura maestra y lista fija](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md)
- [Estado de las tres fases](../ESTADO_INICIAL_FASES_30_IDIOMAS.md)
- [Matriz de cobertura](docs/MATRIZ_COBERTURA_30_IDIOMAS.md)

## Estado conocido

Hay recursos léxicos y ortográficos presentes para 30/30, pendientes de revisión, y 90 muestras originales sintéticas (3 por idioma). Eso no demuestra runtime completo. RUNTIME-30 solo aumenta con procesamiento integrado y pruebas específicas aprobadas por idioma.

## Responsabilidad

Unicode, escrituras complejas, offsets UTF-16, segmentación/tokenización específica, reglas propias y salida estructurada en los 30 idiomas. No adquiere corpus de escritos ni realiza comprensión literaria profunda.


## Último avance técnico — 2026-12-01

La suite integrada contiene dos muestras sintéticas originales por cada uno de los 30 idiomas base, en grafema/palabra/oración: 60 muestras y 180 recorridos, con comprobación de escritura/dirección y offsets UTF-16 sobre el documento canónico. CI #4306: [resultado success](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564), Área 1 1112/1112. Los smoke tests no cierran la aceptación integral RUNTIME-30; ver [detalle y límites](docs/RUNTIME30_INTEGRATION_TESTS.md) y [estado individual](ESTADO_FASE_1_30_IDIOMAS.md).


## Contenido lingüístico original — corte 2026-12-01

Por solicitud expresa del propietario, la producción de contenido original en los 30 idiomas base es la prioridad operativa activa. Se incorporó un segundo lote de **120 textos nuevos (4 por idioma)**, con cuatro clases por lengua. El inventario de textos breves originales asciende a **210 borradores (7 por idioma)**. Ninguno se presenta como corpus humano, gold o recurso aprobado sin revisión competente. Detalle: [lote v0.2.0](docs/OWN_ORIGINAL_LANGUAGE_CONTENT_BATCH_120.md). Verificación: `npm --prefix 1 run verify:content-batch-120`.

## Prioridad y lote vigente — 2026-12-01

La prioridad operativa actual es CONTENIDO-30: crear datos lingüísticos originales directamente en los idiomas objetivo. Se publicó OWN-MORPH-SYNTAX-120 con 120 registros (4 × 30) de morfología y sintaxis. Los contadores de contenido, revisión, corpus empírico, gold y runtime permanecen separados. Detalle: `docs/OWN_ORIGINAL_MORPHOLOGY_SYNTAX_120.md`.

## Nuevo lote regional — 2026-12-01

Se publicó un lote de 67 entradas léxicas contextuales originales, una para cada tag regional adicional del catálogo. Se mantiene separado del contenido base y de los paquetes aprobados. Revisión nativa, derechos y privacidad pendientes; no es corpus empírico ni gold. Detalle: `docs/OWN_REGIONAL_LEXICAL_VARIATION_67.md`.

## Contenido regional nuevo — 2026-12-01

Se sumaron 67 diálogos y 67 micro-narrativas originales, uno de cada clase para cada una de las 67 variantes regionales adicionales. Total: 134 unidades. Continúan como borradores asistidos, pendientes de revisión nativa, derechos y privacidad; no son corpus empírico ni gold. Detalle: `docs/OWN_REGIONAL_DIALOGUE_MICRONARRATIVE_67.md`.


## Nuevo lote de aspecto y referencia temporal — 2026-12-01

Se incorporaron 60 registros originales de borrador (dos por idioma base): 30 ejemplos de aspecto en curso y 30 de secuencia temporal, con predicados, marcadores y eventos anotados mediante offsets UTF-16. Ver [ficha del lote](docs/OWN_ORIGINAL_ASPECT_TEMPORAL_60.md). Verificación: `npm run verify:aspect-temporal`. Revisión nativa, derechos y privacidad pendientes; no es corpus humano, gold ni recurso integrado.


## Nuevo lote base — negación y reciprocidad (2026-12-02)

Se incorporaron 60 borradores originales en los 30 idiomas base: 30 ejemplos de negación oracional y 30 de construcciones recíprocas. Archivo: `data/own-language-packs/drafts/own-original-negation-reciprocity-60-v0.1.0.jsonl`. Cada idioma tiene dos registros, con anotaciones UTF-16 y metadatos de borrador asistido. Ver [ficha y límites](docs/OWN_ORIGINAL_NEGATION_RECIPROCITY_60.md). Verificador: `npm run verify:negation-reciprocity`. La prevalidación estructural durante la generación pasó; Node.js, typecheck, build y CI siguen pendientes.


## CI del lote de negación/reciprocidad — 2026-12-02

Workflow [#46807624819](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46807624819): Type-check/build de Carpeta 1 PASS y suite de Carpeta 1 **1192/1192 PASS**, incluidas las cuatro pruebas del lote (tests 870–873). El workflow global terminó en FAILURE por un error TypeScript en Carpeta 3, `3/src/narrative-event-entity-linking.ts:36`; no pertenece a este lote. Ver [ficha completa](docs/OWN_ORIGINAL_NEGATION_RECIPROCITY_60.md).


## Nuevo lote base — reflexividad y causación (2026-12-02)

Se añadieron 60 borradores originales en los 30 idiomas base: 30 ejemplos de eventos reflexivos y 30 construcciones causativas. Archivo: `data/own-language-packs/drafts/own-original-reflexive-causative-60-v0.1.0.jsonl`. Hay dos registros por idioma, con anotaciones UTF-16 y estados explícitos de borrador. Ver [ficha y límites](docs/OWN_ORIGINAL_REFLEXIVE_CAUSATIVE_60.md). Verificador: `npm run verify:reflexive-causative`. La prevalidación de las filas y spans pasó durante la generación; CI y suite deben confirmarse por workflow.


## CI del lote de reflexividad/causación — 2026-12-02

Workflow [#46808251300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46808251300): type-check/build Carpeta 1 PASS y suite de Carpeta 1 **1196/1196 PASS**, incluidos los cuatro tests del lote (881–884). El workflow global falló por errores sintácticos en Carpeta 3, `3/src/narrative-event-entity-linking.ts:36`; no corresponde a esta tanda. Ver [ficha completa](docs/OWN_ORIGINAL_REFLEXIVE_CAUSATIVE_60.md).


## Nuevo lote base — posesión y existencia (2026-12-02)

Se incorporaron 60 borradores originales en los 30 idiomas base: 30 predicaciones posesivas y 30 predicaciones existenciales, dos registros por idioma. Datos: `data/own-language-packs/drafts/own-original-possession-existential-60-v0.1.0.jsonl`. Anotaciones UTF-16 y perfiles de escritura/dirección alineados con las muestras base. Ficha: [posesión y existencia](docs/OWN_ORIGINAL_POSSESSION_EXISTENTIAL_60.md). Verificador: `npm run verify:possession-existential`. La recuperación final confirmó 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y cero spans inconsistentes. CI pendiente de resultado para el commit actual.


## CI del lote de posesión/existencia — 2026-12-02

Workflow [#46809041509](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46809041509): type-check/build Carpeta 1 PASS; suite de Carpeta 1 **1200/1200 PASS**, incluidos los cuatro tests del lote (881–884). El workflow global falló por incidencias independientes: Carpeta 3, error TS1127 en `narrative-event-entity-linking.ts:38`; Carpeta 2, 979/980, una aserción de 194 slots esperaba 97 y recibió undefined. Ver [ficha de lote y CI](docs/OWN_ORIGINAL_POSSESSION_EXISTENTIAL_60.md).


## Nuevo lote base — instrumental y comitativo (2026-12-02)

Se añadieron 60 borradores originales en los 30 idiomas base: 30 construcciones instrumentales de medio/herramienta + 30 construcciones comitativas de acompañamiento humano. Datos: `data/own-language-packs/drafts/own-original-instrumental-comitative-60-v0.1.0.jsonl`. Ficha: [instrumental y comitativo](docs/OWN_ORIGINAL_INSTRUMENTAL_COMITATIVE_60.md). Verificador: `npm run verify:instrumental-comitative`. La revisión remota confirmó 60 filas, 30/30 idiomas, 60 IDs y oraciones únicas, cero spans incorrectos y perfiles alineados. Los borradores requieren revisión nativa, derechos y privacidad; no son corpus humano, gold ni paquete integrado.


## CI del lote instrumental/comitativo — 2026-12-02

Workflow [#46810182436](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46810182436): Carpeta 1 type-check/build PASS y suite **1204/1204 PASS**, incluidos los cuatro tests nuevos (860–863). Carpeta 2 type-check/build PASS y suite **986/986 PASS**; auditoría/ingesta de recursos también PASS. El workflow global queda en FAILURE por TS1127 en Carpeta 3, `3/src/narrative-event-entity-linking.ts:38`. Ver [ficha y evidencia](docs/OWN_ORIGINAL_INSTRUMENTAL_COMITATIVE_60.md).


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


## DATA-94 — cuatro formas de texto en 30 idiomas (2026-12-02)

Se incorporaron 120 textos originales breves, cuatro por idioma base: observación descriptiva, instrucción procedimental, micro-narrativa y discurso directo. Archivo `data/own-language-packs/drafts/own-original-four-text-forms-120-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_FOUR_TEXT_FORMS_120.md`; verificador `npm run verify:four-text-forms`; cinco pruebas específicas. Los textos son borradores IA candidate, no corpus empírico ni gold; revisión nativa/regional/cultural, derechos y privacidad pendientes, sin integración. No incrementan DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## DATA-95 — polaridad afirmativa y negativa en 30 idiomas (2026-12-02)

Se añadieron 60 borradores originales IA: 30 pares afirmativo/negativo sobre el mismo estado. Archivo `data/own-language-packs/drafts/own-original-polarity-affirmative-negative-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_POLARITY_AFFIRMATIVE_NEGATIVE_60.md`; verificador `npm run verify:polarity`; seis pruebas específicas. La negación se trata como contraste funcional, no como morfología universal. No corpus empírico ni gold; revisión nativa/regional, derechos y privacidad pendientes; sin integración.


## DATA-96 — grado comparativo y superlativo en 30 idiomas (2026-12-02)

Se añadieron 60 borradores originales IA: 30 comparativos y 30 superlativos, emparejados por escenario. Archivo `data/own-language-packs/drafts/own-original-degree-comparative-superlative-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_DEGREE_COMPARATIVE_SUPERLATIVE_60.md`; verificador `npm run verify:degree`; seis pruebas. No se presupone una morfología universal del grado. Borradores no empíricos/no gold, revisión humana pendiente y sin integración.


## DATA-97 — localización espacial interior/exterior en 30 idiomas (2026-12-02)

Se añadieron 60 borradores originales IA: 30 ubicaciones interiores y 30 exteriores, emparejadas por escenario. Archivo `data/own-language-packs/drafts/own-original-spatial-containment-in-out-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_SPATIAL_CONTAINMENT_IN_OUT_60.md`; verificador `npm run verify:spatial-containment`; seis pruebas. No se presupone una preposición universal; revisar casos, partículas y construcciones locativas por lengua. Borradores no empíricos/no gold, revisión humana pendiente y sin integración.


## DATA-98 — localización espacial arriba/abajo en 30 idiomas (2026-12-02)

Se añadieron 60 borradores originales IA: 30 ubicaciones superiores y 30 inferiores, emparejadas por escenario. Archivo `data/own-language-packs/drafts/own-original-spatial-above-below-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_SPATIAL_ABOVE_BELOW_60.md`; verificador `npm run verify:spatial-above-below`; seis pruebas. No se presupone equivalencia universal de preposiciones; revisar casos, partículas y marcos de referencia por lengua. Borradores no empíricos/no gold, revisión humana pendiente y sin integración.


## DATA-99 — localización espacial delante/detrás en 30 idiomas (2026-12-02)

Se añadieron 60 borradores originales IA: 30 ubicaciones anteriores y 30 posteriores, emparejadas por escenario. Archivo `data/own-language-packs/drafts/own-original-spatial-front-behind-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_SPATIAL_FRONT_BEHIND_60.md`; verificador `npm run verify:spatial-front-behind`; seis pruebas. La referencia delante/detrás depende del punto de vista y del marco espacial; revisión por variedad pendiente. Borradores no empíricos/no gold, sin integración.


## DATA-100 — movimiento hacia/desde un punto en 30 idiomas (2026-12-02)

Se añadieron 60 borradores originales IA: 30 movimientos hacia una meta y 30 que se alejan de un punto de referencia. Archivo `data/own-language-packs/drafts/own-original-motion-toward-away-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_MOTION_TOWARD_AWAY_60.md`; verificador `npm run verify:motion-toward-away`; seis pruebas. La expresión de meta, fuente y trayectoria varía tipológicamente y requiere revisión por variedad. Borradores no empíricos/no gold, sin integración.


## DATA-101 — directiva afirmativa y prohibición en 30 idiomas (2026-12-02)

Se añadieron 60 borradores originales IA: 30 peticiones corteses para cerrar una ventana y 30 prohibiciones de cerrarla. Archivo `data/own-language-packs/drafts/own-original-imperative-prohibitive-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_IMPERATIVE_PROHIBITIVE_60.md`; verificador `npm run verify:imperative-prohibitive`; seis pruebas. La forma directiva y el registro varían tipológicamente; revisión por variedad pendiente. Borradores no empíricos/no gold, sin integración.


## DATA-102 — modalidad: capacidad y obligación en 30 idiomas (2026-12-02)

Se añadieron 60 borradores originales IA: 30 expresiones de capacidad para abrir una puerta y 30 de obligación. Archivo `data/own-language-packs/drafts/own-original-modality-ability-obligation-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_MODALITY_ABILITY_OBLIGATION_60.md`; verificador `npm run verify:modality-ability-obligation`; seis pruebas. La modalidad se expresa de formas distintas según lengua y variedad; revisión pendiente. Borradores no empíricos/no gold, sin integración.


## DATA-103 — voz activa y pasiva/foco en paciente en 30 idiomas (2026-12-02)

Se añadieron 60 borradores originales IA: 30 construcciones con agente como sujeto y 30 pasivas o equivalentes centradas en el paciente. Archivo `data/own-language-packs/drafts/own-original-voice-active-passive-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_VOICE_ACTIVE_PASSIVE_60.md`; verificador `npm run verify:voice-active-passive`; seis pruebas. Las lenguas difieren en productividad de la pasiva y estrategias de foco; revisión por variedad pendiente. Borradores no empíricos/no gold, sin integración.


## DATA-104 — relaciones causales y de propósito en 30 idiomas (2026-12-02)

Se incorporaron 60 borradores originales IA: 30 relaciones causales y 30 cláusulas de propósito. Datos: `data/own-language-packs/drafts/own-original-cause-purpose-60-v0.1.0.jsonl`; ficha: `docs/OWN_ORIGINAL_CAUSE_PURPOSE_60.md`; verificador: `npm run verify:cause-purpose`; seis pruebas. Revisar conectores, modo y ambigüedad causal-final por variedad. Borradores no empíricos/no gold, sin integración; revisión humana pendiente.


## DATA-105 — preguntas de lugar y tiempo en 30 idiomas (2026-12-02)

Se añadieron 60 borradores originales IA: 30 preguntas de lugar y 30 de tiempo. Datos: `data/own-language-packs/drafts/own-original-interrogative-place-time-60-v0.1.0.jsonl`; ficha: `docs/OWN_ORIGINAL_INTERROGATIVE_PLACE_TIME_60.md`; verificador: `npm run verify:interrogative-place-time`; seis pruebas. Revisar partículas, orden y estrategias interrogativas por variedad. Borradores no empíricos/no gold, sin integración; revisión humana pendiente.


## DATA-106 — lecturas distributivas y colectivas en 30 idiomas (2026-12-02)

Se incorporaron 60 borradores originales IA: 30 lecturas distributivas y 30 colectivas, con anotaciones de grupo participante, predicado y marcador candidato. Datos: `data/own-language-packs/drafts/own-original-distributive-collective-60-v0.1.0.jsonl`; ficha: `docs/OWN_ORIGINAL_DISTRIBUTIVE_COLLECTIVE_60.md`; verificador: `npm run verify:distributive-collective`; cuatro pruebas. CI confirmada en [workflow #46820129234](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46820129234): build y 1240/1240 tests PASS. Validación automatizada estructural; revisión lingüística humana pendiente. Borradores no empíricos/no gold, sin integración.


## DATA-107 — aspecto progresivo y habitual en 30 idiomas (2026-12-02)

Se añadieron 60 borradores originales IA: 30 eventos en curso y 30 eventos habituales, dos por idioma. Datos `data/own-language-packs/drafts/own-original-aspect-progressive-habitual-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_ASPECT_PROGRESSIVE_HABITUAL_60.md`; verificador `npm run verify:aspect-progressive-habitual`; seis pruebas. Las pistas temporales/aspectuales son candidatas y requieren revisión tipológica. No corpus empírico ni gold; sin integración y revisión humana pendiente.


## DATA-108 — cantidad numérica exacta y aproximada (2026-12-02)

Se incorporaron 60 borradores originales IA: 30 expresiones de cantidad exacta y 30 aproximadas, dos por cada idioma base. Datos `data/own-language-packs/drafts/own-original-exact-approximate-quantity-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_EXACT_APPROXIMATE_QUANTITY_60.md`; verificador `npm run verify:exact-approximate-quantity`; seis pruebas automatizadas. El lote anota pista de cantidad, numeral y sustantivo contado con offsets UTF-16. No es corpus empírico ni gold; revisión humana pendiente y sin integración.


## DATA-109 — transferencia y recepción (2026-12-02)

Se incorporaron 60 borradores originales en los 30 idiomas base: 30 eventos de entrega y 30 de recepción del mismo escenario. Archivo `data/own-language-packs/drafts/own-original-transfer-receipt-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_TRANSFER_RECEIPT_60.md`; verificador `npm run verify:transfer-receipt`; ocho pruebas específicas. Los roles de agente, destinatario, receptor, origen y tema se anotan con offsets UTF-16. Borradores candidate, no corpus empírico ni gold; revisión lingüística y regional pendiente, sin integración.

## Corrección de integridad DATA-108 (2026-12-02)

Se retiraron de las 60 filas tres campos residuales de una plantilla ajena al lote de cantidad (`participantGroupSpan`, `predicateSpan`, `aspectCueSpan`). Se reforzó el verificador y se añadió una prueba para rechazar su reaparición. Los cuatro spans propios de cantidad permanecen validados.


## DATA-110 — gestión de turnos conversacionales (2026-12-02)

Se añadieron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 señales de escucha activa (*backchannel*) y 30 fórmulas para conservar el turno mientras se completa una idea. Archivo `data/own-language-packs/drafts/own-original-turn-management-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_TURN_MANAGEMENT_60.md`; verificador `npm run verify:turn-management`; ocho pruebas específicas. Cada registro marca en UTF-16 el enunciado y la señal conversacional candidata. Revisión nativa, pragmática regional, cultura, derechos y privacidad pendientes; no corpus empírico, no gold y sin integración.


## DATA-111 — eventos meteorológicos (2026-12-02)

Se incorporaron 60 borradores originales asistidos por IA en los 30 idiomas base: 30 eventos de precipitación y 30 de viento fuerte. Archivo `data/own-language-packs/drafts/own-original-meteorological-events-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_METEOROLOGICAL_EVENTS_60.md`; verificador `npm run verify:meteorological-events`; ocho pruebas. Cada registro anota la señal meteorológica, el predicado, el marco temporal y el lugar con offsets UTF-16. Revisión competente/nativa, regional, cultural, derechos y privacidad pendientes; no corpus empírico, no gold y sin integración.


## DATA-112 — transiciones de fase del agua (2026-12-02)

Se añadieron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 ejemplos de congelación del agua y 30 de fusión del hielo. Archivo `data/own-language-packs/drafts/own-original-phase-transitions-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_PHASE_TRANSITIONS_60.md`; verificador `npm run verify:phase-transitions`; ocho pruebas. Se anotan material de origen, predicado de transición, estado resultante, tiempo y ubicación con offsets UTF-16. Revisión competente/nativa, regional, cultural, derechos y privacidad pendientes; no corpus empírico, no gold y sin integración.


## DATA-113 — evaporación y condensación (2026-12-02)

Se incorporaron 60 borradores originales asistidos por IA en 30/30 idiomas base: 30 eventos de evaporación y 30 de condensación. Archivo `data/own-language-packs/drafts/own-original-evaporation-condensation-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_EVAPORATION_CONDENSATION_60.md`; verificador `npm run verify:evaporation-condensation`; ocho pruebas. Se anotan material de origen, transición, estado resultante, tiempo y ubicación con offsets UTF-16. Complementa DATA-112 (congelación/fusión) sin repetir sus procesos. Revisión lingüística competente/nativa, regional, cultural, derechos y privacidad pendiente; no corpus empírico, no gold ni integrado.


## DATA-138 — ensayo ampliado 30 × 4.000 (resultado parcial; lector bloqueado)

El segundo ensayo obtuvo temporalmente **115.414 registros en 30/30 idiomas**, cero errores de API (4.000 en 29 idiomas y 574 tamil), pero el lector bloqueó un registro árabe con espacios periféricos. El lote vivió solo en `RUNNER_TEMP`, no se persistió ni se entrenó. DATA-146 añade filtro de adquisición/auditoría y prueba. Fichas: [DATA-138](docs/DATA_138_TATOEBA_4000_PER_LANGUAGE_E2E.md), [DATA-146](docs/DATA_146_TATOEBA_EDGE_WHITESPACE_FILTER.md). No contabilizar como corpus final.


## DATA-139 — perfil estadístico Unicode por idioma

Se añadió `scripts/train-character-ngram-profiles.mjs`, que consume manifiestos externos auditados mediante el lector streaming y produce perfiles privados de n-gramas Unicode (órdenes 1–3), con claves SHA-256 y sin persistir transcripciones ni n-gramas literales. La normalización aplica NFC y minúsculas sensibles al locale del idioma (incluye pruebas para turco/azerí/griego). Es un baseline estadístico ortográfico, **no un LLM ni un modelo semántico**. Guía: [entrenamiento de perfiles Unicode](docs/CHARACTER_NGRAM_PROFILE_TRAINING.md). CI de esta corrección en curso; no contabilizar como modelo lingüístico neuronal ni comprensión.


## DATA-140 — pipeline local de corpus a perfil estadístico

Se incorporó `npm run prepare:and-train:external-profiles --prefix 1 -- --languages=all --max-per-language=4000`: descarga, auditoría, manifiesto, lector streaming y perfil Unicode estadístico en una sola ejecución local. El resultado distingue cobertura 30/30 de selecciones parciales y bloquea el entrenamiento cuando falla una puerta anterior. Guía: [DATA-140](docs/DATA_140_PRIVATE_CORPUS_TO_PROFILE_PIPELINE.md). El perfil no es un LLM ni comprensión narrativa; corpus y artefactos quedan privados.


## DATA-142 — telemetría de adquisición por página

El importador ahora emite progreso seguro al terminar cada página (idioma, licencia, página y contadores); no registra transcripciones, IDs ni URLs de consulta. La telemetría llega al CLI, preparación privada, pipeline completo y job DATA-138. Prueba de privacidad incluida. Guía: [DATA-142](docs/DATA_142_TATOEBA_PAGE_PROGRESS_TELEMETRY.md). CI Área 1: **1.759/1.759 PASS**, 0 fallos.

## DATA-143 — presupuesto global y circuito de adquisición

Se corrigió el presupuesto de espera: ahora es compartido para toda la ingesta, no por respuesta. El ensayo masivo usa 60.000 ms acumulados y 15.000 ms de timeout por petición. Si el proveedor sigue fallando, el circuito corta las consultas posteriores. Guía: [DATA-143](docs/DATA_143_ACQUISITION_WIDE_RETRY_BUDGET.md). CI de la nueva regresión pendiente.

## DATA-146 — rechazo de texto con espacios periféricos

El ensayo real de 115.414 filas llegó a 30/30, pero el lector detectó un registro árabe con espacios periféricos. El importador ahora lo rechaza sin alterar texto fuente y el auditor aplica el mismo contrato. Área 1 CI: **1.767/1.767 PASS**; versión más reciente del fixture reforzado aún en CI. [Ficha DATA-146](docs/DATA_146_TATOEBA_EDGE_WHITESPACE_FILTER.md).

## DATA-146 — filtro de whitespace en transcripciones Tatoeba

El ensayo de 115.414 registros temporales llegó a 30/30, pero el lector bloqueó un registro árabe con whitespace periférico. El importador ahora lo descarta con `surrounding-whitespace` sin cambiar texto fuente; la auditoría replica el contrato. Área 1 CI: **1.769/1.769 PASS**, incluyendo auditoría contra cambios con hashes recalculados. Integración cruzada pendiente de cierre. [Ficha DATA-146](docs/DATA_146_TATOEBA_EDGE_WHITESPACE_FILTER.md).

## DATA-145 — marcador de finalización segura

Antes de producir el archivo final, el estado privado marca el idioma como `finalizing`; un checkpoint y un final simultáneos solo se reconcilian si el marcador existe y ambos snapshots coinciden campo por campo. Si no, la reanudación se bloquea antes de consultar la red. Guía: [DATA-145](docs/DATA_145_FINALIZATION_MARKER_RECOVERY.md). CI pendiente.

## DATA-144 — adquisición reanudable por checkpoints privados

Cada página aceptada se conserva en un checkpoint JSONL privado y validado. Tras una interrupción, `--resume` continúa con los mismos idiomas/licencias/límites, revalida cada registro y evita duplicados; los checkpoints parciales bloquean auditoría y entrenamiento. Guía y comandos: [DATA-144](docs/DATA_144_RESUMABLE_TATOEBA_ACQUISITION.md). Versión actual: Área 1 **1.765/1.765 PASS**; integración cruzada de la última revisión aún pendiente. [Evidencia y comandos DATA-144](docs/DATA_144_RESUMABLE_TATOEBA_ACQUISITION.md).

## DATA-143 — presupuesto total de reintentos y circuito de adquisición

Se comparte un presupuesto de 120.000 ms por ejecución; DATA-138 configura 60.000 ms acumulados y 15.000 ms de timeout por petición. Tras agotar el presupuesto, la adquisición deja de consultar Tatoeba. CI Área 1: **1.761/1.761 PASS**, 0 fallos. Integración cruzada #47026616684 falló únicamente en una aserción de puntuación de Carpeta 3 (test 955); las suites de Carpetas 1 y 2 y la integración real pasaron. [Ficha DATA-143](docs/DATA_143_ACQUISITION_WIDE_RETRY_BUDGET.md).

## DATA-141 — límites de espera del proveedor Tatoeba

Se acotó a 120 segundos el `Retry-After`; una espera superior aborta esa consulta y bloquea manifiesto/entrenamiento, respetando el límite del proveedor sin colgar indefinidamente. Prueba de regresión: `HTTP 429` con `Retry-After: 3600`. Ficha: [DATA-141](docs/DATA_141_TATOEBA_RETRY_AFTER_BOUND.md). CI Área 1 **1.758/1.758 PASS** e integración cruzada **success**.


## Preparación local privada de corpus externos

Desde la raíz del repositorio, para adquirir y auditar datos externos de entrenamiento sin versionarlos:

```bash
npm run prepare:external-training-data --prefix 1 -- --languages=all --max-per-language=2000
```

El destino predeterminado es `1/data/external-corpus/acquired/`, excluido de Git. El comando ejecuta adquisición, auditoría, manifiesto y lectura streaming verificada; no imprime transcripciones y no entrena el modelo. La guía completa está en [Tatoeba — adquisición y auditoría](docs/TATOEBA_CORPUS_TRAINING_AND_AUDIT.md#11-preparación-local-privada-en-una-sola-orden--data-131).


## DATA-148 — progreso seguro del entrenamiento Unicode

El entrenador del perfil estadístico emite contadores cada 1.000 filas (`recordsUsed`, idiomas vistos y lenguaje actual). La telemetría no muestra frases ni n-gramas, y se propaga al CLI y a GitHub Actions. La prueba simula 1.000 filas y verifica la privacidad. Guía: [DATA-148](docs/DATA_148_SAFE_TRAINING_PROGRESS.md). CI Área 1: **1.778/1.778 PASS**; integración cruzada #47030806198: **success**.

## DATA-147 — diagnóstico agregado de corpus externo

Se añadió `npm run audit:external-corpus-quality --prefix 1 -- --manifest=RUTA`: recorre el manifiesto con el lector streaming verificado y produce, por idioma, métricas de volumen, duplicados, fuentes, licencias, longitud, diversidad Unicode y escrituras. El informe contiene agregados únicamente; no persiste frases, IDs ni hashes por oración. No descarga corpus ni entrena parámetros. CI: 1.778/1.778 PASS en Carpeta 1 y workflow cruzado success. [Ficha DATA-147](docs/DATA_147_EXTERNAL_CORPUS_QUALITY_AUDIT.md).


## DATA-149 — candidato Common Voice Spontaneous Shared Task

Se auditó un bundle CC0 separado con particiones train/dev para 21 idiomas. La única coincidencia útil con el proyecto encontrada hasta ahora es el candidato regional `el-CY` (griego chipriota), que no se mezcla con `el`. El bundle no se descargó ni importó; no aumenta cobertura base 30/30 ni recuentos de entrenamiento. [Ficha DATA-149](docs/DATA_149_COMMON_VOICE_SPONTANEOUS_SHARED_TASK_CANDIDATE.md).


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

La adquisición Tatoeba emite ahora un evento seguro antes de consultar cada idioma, mostrando `idioma`, `n/30` y objetivo sin exponer textos. Se transmite al pipeline de preparación/perfil y al log del workflow live. Prueba específica aprobada; CI Área 1 #47035668966 (1.782/1.782 PASS) y cross-area #47035852157 success. [Ficha DATA-154](docs/DATA_154_TATOEBA_LANGUAGE_START_PROGRESS.md).


DATA-154: evento de inicio por idioma añadido; CI #47035668966 1.782/1.782 PASS; Windows #47034828090 success; integración cruzada #47035852157 success. El lote real DATA-138 está completado: 115.414 filas, 30/30 idiomas; los datos permanecen temporales en RUNNER_TEMP.


## Resultado confirmado DATA-138 — 2026-12-03

El workflow [#47032338129](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47032338129) terminó `success`: **115.414 registros reales Tatoeba**, 30/30 idiomas, cero errores, auditoría 0 incidencias, manifiesto/lector/DATA-147 con SHA-256 coincidente y perfil entrenado de 30 idiomas con hash independiente verificado. 28 idiomas alcanzaron 4.000; Urdu 2.840; Tamil 574. Los datos permanecen temporales en GitHub Actions, no en el PC. [DATA-138](docs/DATA_138_TATOEBA_4000_PER_LANGUAGE_E2E.md).

## DATA-157 — Common Voice para reforzar Tamil y Urdu

El lanzador admite `-CommonVoiceTamilTrainTsv` y `-CommonVoiceUrduTrainTsv` para los paquetes oficiales Scripted Speech 27.0 CC0 descargados manualmente y extraídos a `train.tsv`. Importa solo transcripciones train, descarta IDs/audio/demografía y vuelve a auditar/entrenar junto con Tatoeba. Aún no se han importado paquetes Common Voice reales; no sumar esos registros hasta pasar auditoría. [Guía de importación](docs/COMMON_VOICE_TRANSCRIPT_IMPORT.md).


## DATA-157 — importación local Common Voice Tamil/Urdu

El lanzador Windows admite TSV train locales para Tamil (`ta`) y Urdu (`ur`) de Common Voice Scripted Speech 27.0 CC0, los combina con Tatoeba y vuelve a auditar el manifiesto/perfil. No se han descargado aún esos paquetes; contador Common Voice importado = 0. [Ficha DATA-157](docs/DATA_157_COMMON_VOICE_TAMIL_URDU_TOPUP.md).


## DATA-160 — ampliar corpus local sin volver a adquirir Tatoeba

El lanzador ahora admite `-ReuseExistingTatoeba`: exige auditoría completa del último lote privado (30/30, sin errores/parciales) y compara los SHA-256 antes de regenerar manifiesto/perfil; no consulta la red ni borra el corpus. Úsalo junto con los TSV Common Voice locales. [Guía DATA-153](docs/DATA_153_WINDOWS_PRIVATE_CORPUS_LAUNCHER.md).


## DATA-160 — top-up sin repetir Tatoeba

`-ReuseExistingTatoeba` verifica y reutiliza la copia Tatoeba local 30/30, evita nuevas llamadas de red y reconstruye el manifiesto/perfil con Common Voice. Requiere el mismo `-OutputRoot`; `-Resume`, `-Cc0Only` y `-DryRun` son incompatibles. [Guía DATA-160](docs/DATA_160_TATOEBA_REUSE_FOR_LOCAL_TOPUPS.md).

---

## Estado vigente comprobado — 4 de diciembre de 2026

La referencia operativa es [ESTADO_FASE_1_30_IDIOMAS.md](ESTADO_FASE_1_30_IDIOMAS.md). La evidencia más reciente consultada muestra:

- [CI Área 1 #47276435671](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47276435671): build, pruebas completas, benchmarks, auditoría de paquetes propios y verificación de muestras originales en `success`.
- Matriz Node.js 26 del mismo workflow: Linux, Windows y macOS en `success`.
- [Integración transversal #47276609396](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47276609396) y [Área 2-3 #47276609451](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47276609451): `success` en `main`.
- En ese corte del 2026-12-04, los pasos de adquisición, importación y entrenamiento externos se omitieron conforme a la política reference-only que entonces estaba vigente; ese resultado es histórico y no una prohibición actual general. Los workflows y launchers heredados concretos continúan sujetos a sus hard-stops técnicos hasta que sus controles específicos se adapten; esto no restringe los flujos autorizados de otras áreas ni el entrenador dedicado de RUNTIME-30.

**Lectura correcta de la cobertura:** hay rutas técnicas de prueba para las 30 bases y 97 tags catalogados; la evaluación IA funcional por idioma/variante/capa está pendiente de medición documentada. Chino, japonés, tailandés y vietnamita siguen requiriendo recursos léxicos propios por variante y adaptación de los loaders a procedencia ai-reviewed. Las pruebas sintéticas no sustituyen la evaluación funcional adversarial.

**No cerrar RUNTIME-30** hasta completar evaluación IA por idioma/variante/capa, activar recursos con procedencia ai-reviewed trazable, completar análisis lingüísticos faltantes y superar pruebas visuales/multiplataforma. La validación humana externa no es requisito. No usar corpus externos históricos ni sus perfiles temporales como datos del producto.
---

## Validación terminal de código e integración — 2026-12-04

**Commit validado:** `d3ef43a2f5668a1024b201357644a1fc9a5cd2be`.

- [Área 1 #47278461730](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461730): `success`; build/type-check, auditorías Unicode, **2.005/2.005 pruebas**, benchmark, auditoría de los 30 paquetes propios y verificación de muestras originales. Node.js 26 en Ubuntu, Windows y macOS: `success`.
- [Integración transversal #47278461668](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461668): `success`; builds de las tres áreas, ingesta de recursos originales locales en Área 2, interpretación de borradores sintéticos originales en los 30 idiomas, suites: Área 1 **2.005/2.005**, Área 2 **1.204/1.204**, Área 3 **2.583/2.583**, integración real **23/23**.
- [Regresiones sintéticas y guards de política #47278461805](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461805): `success`.
- [Guardas de código histórico Common Voice #47278461678](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461678) y [hard-stop de launchers Windows #47278461629](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461629): `success`.
- La ejecución de adquisición/entrenamiento externo [#47278461768](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461768) quedó `skipped` en el corte del 2026-12-04, conforme a `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`, política que quedó supersedida como prohibición general el 2026-12-06. El registro confirma únicamente que aquella ejecución no descargó ni incorporó corpus externos.

**Interpretación:** la compilación, las suites técnicas y la integración entre áreas están verificadas. La aceptación lingüística gold sigue en **0/30 idiomas y 0/97 variantes**; estos PASS no equivalen a certificación de hablantes nativos, cobertura completa de variantes ni comprensión narrativa aprobada.



**Recepción de revisión de morfología y sintaxis:** se incorporó un kit para 120 borradores base (30 idiomas) y 134 regionales (67 variantes), con 1.284 espacios distribuidos en revisión nativa, especialización regional y derechos. Los hashes se fijan por archivo y por fila; las correcciones no alteran las fuentes ni activan paquetes. Guía: [MORPHOLOGY_SYNTAX_REVIEW_INTAKE.md](docs/MORPHOLOGY_SYNTAX_REVIEW_INTAKE.md). Comandos: `npm run create:morphology-syntax-review-kit --prefix 1`, `npm run audit:morphology-syntax-reviews --prefix 1` y `npm run verify:morphology-syntax-review-intake --prefix 1`.


**Puntuación en variantes adicionales:** se añadió recepción independiente para 372 muestras de 62 variantes regionales y 30 muestras tradicionales chinas de cinco tags Hant. Son 402 muestras y 2.412 espacios de revisión en carriles nativo, variante y derechos. El inventario advierte que las líneas base compartidas no prueban diferencias regionales; las muestras Hant son independientes de Hans. Guía: [PUNCTUATION_VARIANT_REVIEW_INTAKE.md](docs/PUNCTUATION_VARIANT_REVIEW_INTAKE.md). Comandos: `npm run create:punctuation-variant-review-kit --prefix 1`, `npm run audit:punctuation-variant-reviews --prefix 1` y `npm run verify:punctuation-variant-review-intake --prefix 1`.


## Registro histórico de permisos RUNTIME-30 — 2026-12-05

En el corte del 2026-12-05 se describía una autorización temporal de entrenamiento/evaluación RUNTIME-30 para un pipeline Tatoeba específico. Esa configuración quedó sustituida por las autorizaciones específicas de RUNTIME-30 del 2026-12-05/06 y su allowlist exacta de 30 fuentes. No debe leerse como permiso vigente para entrenar RUNTIME-30 con CC BY 2.0 FR ni como límite del permiso transversal de DATA-30/COMPRENSIÓN-30. La autorización transversal actual está en [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md); los usos se determinan por fuente/release y finalidad.
