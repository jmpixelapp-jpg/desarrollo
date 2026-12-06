> **PRECEDENCIA DOCUMENTAL — 2026-12-06:** este archivo conserva cortes históricos de RUNTIME-30. Las declaraciones fechadas «reference-only» describen la política de aquel momento y quedaron supersedidas como prohibición general por [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md). RUNTIME-30 conserva su allowlist específica para sus pipelines de entrenamiento; esa limitación no restringe el permiso transversal de DATA-30 ni COMPRENSIÓN-30. Los registros de workflows skipped siguen siendo hechos históricos y no se convierten en órdenes de prohibición general.

## 2026-12-06 — directiva operativa de evaluación por IA

- El propietario confirmó que RUNTIME-30 no tendrá validación humana externa obligatoria. El asistente asume evaluación lingüística, revisión adversarial, corrección y regresiones para morfología, sintaxis, semántica, relaciones, pragmática e integración.
- Política canónica: [RUNTIME30_AI_EVALUATION_POLICY.md](docs/RUNTIME30_AI_EVALUATION_POLICY.md). Las instrucciones raíz `AGENTS.md` y `PROJECT_PERMISSIONS.md`, el README y los documentos operativos fueron alineados.
- Los contadores históricos `0/30` y `0/97` corresponden a aceptación humana/gold bajo la política anterior; no son el indicador de evaluación IA. La cobertura AI-evaluated actual queda **pendiente de medición por idioma, variante y capa** hasta ejecutar y registrar el protocolo. No se inventan porcentajes.
- Se identificó deuda técnica: algunos loaders/manifiestos históricos todavía exigen dos referencias de revisores humanos para activar recursos. Ese requisito ya no es política de aceptación y debe sustituirse por procedencia `ai-reviewed` verificable antes de declarar esos recursos integrados. No simular revisores humanos.
- El conjunto de fuentes autorizadas permanece intacto (las mismas 30 entradas CC0/dominio público verificable de la allowlist), pero el alcance de uso se amplió expresamente el 2026-12-06: ahora permite entrenamiento estadístico y entrenamiento neuronal privado de un modelo propio. No se habilitan nuevas colecciones ni licencias no autorizadas. Véase [autorización neuronal](docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md).

---

> **POLÍTICA VIGENTE RUNTIME-30 — 2026-12-06:** no se requiere validación humana externa. El asistente asume la evaluación lingüística interna por IA, revisión adversarial, corrección y regresiones. Los contadores históricos `0/30` y `0/97` se referían a aceptación humana y no representan el progreso de evaluación IA. El estado AI-evaluated debe medirse y documentarse por idioma, variante y capa. Véase [política de evaluación IA](docs/RUNTIME30_AI_EVALUATION_POLICY.md). El conjunto de fuentes autorizadas no se amplía: siguen siendo las mismas 30 entradas. El alcance de uso sí se amplió expresamente el 2026-12-06 para permitir entrenamiento neuronal privado del modelo propio, además del estadístico.

---

## 2026-12-05 — Segundo entrenamiento real autorizado y pruebas integradas completados

- Workflow de corpus [#47513452761](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47513452761): **success**; adquisición, entrenamiento, prueba de consumo y limpieza final del runner terminaron correctamente.
- Procesamiento real: **30/30 idiomas**, **150 registros**, **180.000 puntos de código muestreados** (máximo configurado de 6.000 por idioma), **30/30 perfiles consumidos/verificados** mediante `processLanguageDocument`.
- Perfil derivado privado de n-gramas Unicode de caracteres 1–3: **6.898.255 bytes**; SHA-256 `ff5376301a0cfb1024ec106834b6d26a510579d2cfa62ee096b784fbf2eb5b42`. No es red neuronal, parser ni modelo semántico. El informe del job declara `rawTextPersisted=false`, `rawTextUploaded=false`, `neuralModelTrained=false`, `independentGoldValidation=false`; el directorio temporal se eliminó en la tarea final.
- CI focal del contrato semántico/morfológico vigente [#47515875689](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47515875689): build/type-check PASS, **343/343 pruebas PASS**, **9/9 controles de autorización/licencia PASS**.
- Suite completa de regresiones RUNTIME-30 [#47515713606](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47515713606): **2.313/2.313 pruebas PASS**, 0 fallos; **9/9 guardas PASS**, sin invocación de adquisición de corpus.
- Matriz Node.js 26: Windows, Ubuntu y macOS, **3/3 jobs SUCCESS** en el run #47515713555. Ese workflow tuvo cancelación en una etapa separada de Área 1; no se presenta como success global.
- Contratos vigentes: interpretación schema **1.3.0** / engine **0.7.0**; runtime documental schema **1.13.0** / engine **0.6.40**. Roles semánticos separan respaldo sintáctico y certeza morfológica; las FEATS se cotejan con el token fuente.
- Una revalidación adicional de consumo del perfil sobre runtime 0.6.40 [#47515713529](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47515713529) continúa en cola; no se cuenta como otro entrenamiento hasta que termine.
- Aceptación por gold/hablantes competentes continúa en **0/30 idiomas y 0/97 variantes**.

---

## 2026-12-05 — Segundo entrenamiento real autorizado RUNTIME-30 completado

- Workflow [#47513452761](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47513452761): **success**. La adquisición, el entrenamiento estadístico, las pruebas de consumo por runtime y la etapa final de limpieza del runner terminaron correctamente.
- Cobertura procesada: **30/30 idiomas**, **150 registros** de las 30 fuentes exactas de la allowlist y **180.000 puntos de código muestreados** (máximo configurado: 6.000 por idioma).
- Perfil privado derivado: **6.898.255 bytes**, SHA-256 `ff5376301a0cfb1024ec106834b6d26a510579d2cfa62ee096b784fbf2eb5b42`; **30/30 idiomas** consumieron/verificaron el perfil mediante `processLanguageDocument`.
- Privacidad y tipo de entrenamiento en el informe: `rawTextPersisted=false`, `rawTextUploaded=false`, `neuralModelTrained=false`, `independentGoldValidation=false`. El workflow borró el directorio temporal que contenía textos, OCR y perfil. En Git queda únicamente la documentación agregada y el hash, no el corpus ni el perfil.
- Esto es un perfil estadístico privado de n-gramas de caracteres Unicode 1–3; no es modelo neuronal, parser morfológico/sintáctico, modelo semántico ni demostración de comprensión abierta.
- La CI focal del contrato semántico versionado [#47515713593](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47515713593): build/type-check PASS, **343/343 regresiones PASS**, 0 fallos; **9/9 controles de licencia/autorización PASS**.
- La suite completa de Área 1 [#47515713606](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47515713606) sigue en ejecución al registrar esta entrada; no se le atribuye resultado final aún.
- El contrato semántico/morfológico vigente: reconciliación schema **1.3.0**, engine **0.7.0**; runtime documental schema **1.13.0**, engine **0.6.40**.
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

## 2026-12-05 — RUNTIME-30: CI actualizada y entrenamiento ampliado sin cancelación por push

- [CI focalizada #47505525988](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47505525988): build/type-check PASS, controles de política/licencia **9/9 PASS**, regresiones RUNTIME-30 y arnés de corpus real **325/325 PASS**, 0 fallos.
- El diagnóstico del corpus separa ocho componentes lingüísticos y clasifica estados completos/parciales/no disponibles/rechazados, ausencia explícita de recurso y estados desconocidos. Los estados ausentes/malformados no inflan la cobertura ejecutada; la revisión de notas culturales se cuenta cuando realmente se ejecutó, incluso sin hallar nota.
- El entrenamiento automático ahora usa un máximo de **6.000 puntos de código por idioma** (hasta 180.000 en total, con separación 75% entrenamiento / 25% holdout interno por obra). El perfil permitido sigue siendo estadístico Unicode n-grama 1–3, privado y temporal; no es un modelo semántico ni un parser.
- Se consolidó un solo workflow automático de adquisición/entrenamiento; el workflow redundante quedó como ejecución manual. La concurrencia del workflow automático usa cola sin cancelar la ejecución activa al llegar otro commit.
- Nueva ejecución ampliada: [#47505584940](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47505584940), en cola al registrar esta entrada. Los reintentos previos #47504934508 y #47505468264 se cancelaron antes de completar adquisición; en ambos, la limpieza del runner terminó correctamente. No atribuirles un segundo entrenamiento completado.
- El primer entrenamiento real sigue confirmado en [#47502984183](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47502984183): 30/30 idiomas, 90 registros, 120.000 puntos de código y 30/30 perfiles consumidos por el runtime.
- Aceptación lingüística gold/independiente permanece **0/30 idiomas y 0/97 variantes**.

---

## Actualización de ejecución — 2026-12-05, última observación

- Entrenamiento repetido autorizado [#47504934508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504934508): instalación de herramientas y dependencias, compilación/type-check y validación de la allowlist terminaron correctamente. El job avanzó a **adquisición de las 30 fuentes, entrenamiento y pruebas de integración del perfil**. Limpieza de OCR/perfil/reporte aún pendiente; no contar como completado hasta que el job y la limpieza terminen en success.
- La CI focalizada de los cambios del arnés [#47504937803](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504937803) está completa: 323/323 pruebas, 9/9 guardas de licencia/política, build y type-check PASS.

---

## 2026-12-05 — RUNTIME-30: pruebas de corpus real preservan oraciones, grafemas y cobertura por componente

- Cambios en main: fragmentación de muestras de literatura por límites de oración del locale (Intl.Segmenter); fallback por grafemas cuando una oración supera 12.000 puntos de código; comprobación de reconstrucción exacta y del límite de cada bloque.
- El runner informa ocho componentes por separado: morfología, sintaxis, relaciones gramaticales, significado contextual, relaciones semánticas, reconciliación de ambigüedad, modismos/pragmática y notas culturales. Cuenta estados ejecutados/no ejecutados por bloque e idioma; la ausencia de paquetes revisados queda explícita como not-executed-no-reviewed-resource.
- Pruebas añadidas para inglés y chino, grafemas combinados, secuencias emoji, reconstrucción y estados parciales/ausentes: [CI focalizada #47504937803](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504937803), **323/323 PASS**, 0 fallos; **9/9 guardas** de política/licencia PASS; build/type-check PASS.
- Commits: fragmentación 5ee5686c617aa71e7fe9e4ea532d513b78d954e2; primer conjunto de pruebas 1f7bbedfd733cf7c14a3777f63bcb2b834889b92; activación CI f9a2881067c9b5c2214eff24cbbabe5d82dbb6dc; métricas por componente 0436e1584de9cebcf2c00c1a7513fa4d469d8af4; pruebas por componente 37f9df8a2adcdf16ed706cdaa9fcca83e4fb0a28; política documentada 7a2bf4ace780a757b0f8a5fdbce93a969fcc46a7.
- Alcance: es una mejora del arnés de evaluación de texto auténtico, no un parser nuevo ni aprendizaje de reglas lingüísticas. Los libros no están anotados como gold; los estados de ejecución no prueban corrección semántica o cultural.
- Entrenamiento: sigue vigente el primer resultado real confirmado #47502984183 (30/30 idiomas, 90 registros, 120.000 puntos de código, perfil estadístico Unicode n-grama 1–3). La repetición #47504934508 estaba aún en compilación/verificación de allowlist, antes de adquirir fuentes, al registrar esta entrada. No se contabiliza como segunda ejecución completa hasta que entrenamiento y limpieza terminen con éxito.
- Aceptación lingüística independiente: **0/30 idiomas, 0/97 variantes**. No cambia por CI, smoke tests ni perfil estadístico.

---

## 2026-12-05 — RUNTIME-30: CI focalizada actualizada y verificación documental

- [Run #47504128797](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504128797): build/type-check PASS, guardas de política 9/9 PASS y suite RUNTIME-30 **310/310 PASS**, 0 fallos. La lista de pruebas incluye la comprobación de consistencia de estado y las regresiones de evidencia contextual.
- La suite integral previa run #47503713196 reportó 2.289/2.290 por un único encabezado documental fuera de la expectativa. Se restauraron los rótulos histórico/vigente y la prueba de consistencia pasó en el run focalizado; no se atribuye un nuevo total a la suite integral completa porque no se repitió en ese mismo workflow.
- Matriz Node.js 26 para Windows, Ubuntu y macOS: 3/3 SUCCESS en run #47503713196.
- Entrenamiento privado de corpus real ya completado en run #47502984183; repetición sobre runtime 0.6.37/0.4.0 todavía en curso.
- La aceptación lingüística continúa **0/30 idiomas y 0/97 variantes**; el perfil estadístico no es gold ni certificación de comprensión.

---

## 2026-12-05 — RUNTIME-30: primer entrenamiento estadístico real completado (30/30)

**Ejecución:** [workflow de entrenamiento autorizado #47502984183](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47502984183), terminado `success`.

- Adquisición temporal y entrenamiento con las 30 fuentes exactas de la allowlist vigente OWNER-CC0-PD-TRAINING-2026-12-05.
- Perfil entrenado: `statistical-character-ngram-profile`, n-gramas de caracteres Unicode de órdenes 1–3 con claves SHA-256.
- **30/30 idiomas entrenados**, **90 registros**, **120.000 puntos de código** muestreados.
- **30/30 idiomas** pasaron la verificación de consumo del perfil por `processLanguageDocument`.
- Perfil derivado privado: 5.454.126 bytes; SHA-256 `38d100360dc468610bba7f03be0fb6ebe0fdb54547d1f49fb9a3d109926b38f5`. No se conserva en GitHub; solo se registra el hash.
- Las 28 pruebas del pipeline de adquisición/entrenamiento pasaron. La etapa posterior de eliminación del perfil y del reporte temporal también terminó `success`; no se subió texto fuente ni artefactos privados.
- Limitación: es un perfil ortográfico estadístico, no una red neuronal, parser morfológico/sintáctico, modelo semántico ni gold. El holdout es interno a la misma obra por idioma y no prueba generalización independiente.
- Aceptación lingüística independiente continúa en **0/30 idiomas y 0/97 variantes**.

**Repetición sobre el runtime actualizado:** workflow #47503713294 se mantiene en curso en la etapa de adquisición/entrenamiento. No se anticipa ni contabiliza hasta ver el resultado terminal y la limpieza.

---

## 2026-12-05 — RUNTIME-30: evidencia contextual y pragmática ligada al bloque original

- Reconciliador 0.4.0 y validación de ventanas contextuales: commit `007e50e15c4674fc37c0b11066d322262e9ddbd8`; refinamiento de ventana exacta: `8ca1d1fbb66a11dc9a425e5bdcc904390c9904dd`.
- Runtime 0.6.37 pasa el bloque fuente y offset UTF-16 al reconciliador: `68c40ff097633539cbf854b531f1ca441d197059`.
- Pruebas focalizadas RUNTIME-30: **307/307 PASS**, 9/9 controles PASS; build/type-check PASS. Evidencia: [run #47503713213](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47503713213).
- Matriz Node.js 26: Windows, Ubuntu y macOS **3/3 SUCCESS** en [run #47503713196](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47503713196).
- Suite integral Área 1: 2.289/2.290 en esa ejecución; el único fallo fue la comprobación del encabezado operativo en ESTADO_Y_PROGRESO.md, no los motores lingüísticos. El encabezado fue restaurado y el test de consistencia se añadió al workflow focalizado para que futuras ediciones de estado activen la regresión.
- La validación de spans demuestra correspondencia con el texto citado; no demuestra que el sentido o patrón sea lingüísticamente correcto.
- Aceptación gold sigue en **0/30 y 0/97**.

---

## 2026-12-05 — RUNTIME-30: verificación de spans de evidencia contextual y pragmática

**Cambio funcional en main:**  
- Reconciliador 0.4.0: commit 007e50e15c4674fc37c0b11066d322262e9ddbd8. La conciliación acepta contextText y contextStartUtf16, verifica que la ventana original contenga exactamente la oración y comprueba los spans de cada pista positiva/contradictoria. La comparación usa Unicode Full Case Folding (modo turco para tr), exige que las pistas estén dentro de la ventana y no se superpongan con el término/expresión, y valida consistencia entre conteos y puntuación. Rechaza spans desplazados o texto de pista que no coincide con la fuente.
- Integración documental: commit 68c40ff097633539cbf854b531f1ca441d197059. El runtime pasa el texto original y offset del bloque a la reconciliación siempre que el bloque respete el límite de ventana de las capas.
- Pruebas añadidas: commit fe6543e65e48d600610f13827abce0755ddf3dfb. Casos de pista fuera de la oración pero dentro del párrafo, pista adulterada y ventana que no contiene exactamente la oración.
- Especificación actualizada: commits befbd95fb2902b373a13ce4e9321708ec38846ca, 6eeadbceab89b0c76fbab4b84108d97cddd7d38b, 1792d5ad0961651c49e066e19ec30a961cc35cea y f1e690c478d3754b9286a16eaae691a9724d497b.

**Qué mejora:** fortalece la evidencia de significado contextual y pragmática y su validación conjunta con morfología/sintaxis/roles. El runtime ya no acepta una pista declarada si su span no se puede reconstruir desde el bloque original. Esto prueba procedencia textual, no corrección lingüística del sentido ni adecuación idiomática.

**Validación pendiente:** consultar CI del commit de pruebas e integración del runtime antes de declarar la mejora validada. La aceptación lingüística sigue en **0/30 idiomas y 0/97 variantes**; el entrenamiento estadístico autorizado sigue siendo una línea separada.

---

## 2026-12-05 — RUNTIME-30: permiso vigente y estado de entrenamiento privado

**Política prevalente:** OWNER-CC0-PD-TRAINING-2026-12-05, definida en PROJECT_PERMISSIONS.md y AGENTS.md. Autoriza exclusivamente las 30 fuentes exactas de data/external-corpus/authorized-literature-sources-v1.json para entrenamiento estadístico y entrenamiento neuronal privado del modelo propio, conforme a sus políticas específicas. Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA y fuentes fuera de la lista siguen bloqueados.

**Cambios documentales ya integrados en main:** cinco capas lingüísticas (91eafb01e25af0b545024102f669ddece762cbcc); política de corpus (f9f8a3a7c0e3a2e0a69f13e5ace80c6c3b990a9c); corrección del reporte real (7d0223eb02448056bd4673cdf06763f29f306040); README e índice operativo corregidos para que los permisos históricos no se presenten como vigentes.

**Workflow privado añadido:** .github/workflows/runtime30-authorized-literature-training.yml, commit 97fcf67b454c60d4961b6789e598157ac6e429e5, ejecución https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47502984183. En la última observación, instalación de herramientas, dependencias, build TypeScript y verificación de allowlist/contratos terminaron success. La adquisición/entrenamiento seguía in_progress y la limpieza pendiente. No registrar adquisición ni entrenamiento como completados hasta que el job termine en success. Perfil y reporte se mantienen en RUNNER_TEMP y se eliminan; no se publican artefactos.

**Alcance del entrenamiento:** perfil estadístico ortográfico de n-gramas de caracteres Unicode hasheados, órdenes 1–3, muestra limitada por cada una de las 30 fuentes y holdout interno de la misma obra. No es un LLM, parser morfológico/sintáctico ni modelo semántico; no acredita comprensión abierta.

**Brecha lingüística:** aceptación gold continúa en 0/30 idiomas y 0/97 variantes. La última auditoría técnica disponible registró 30 paquetes base, 97 variantes, 90 pares declarados/con integridad y 0 pares aprobados por revisión independiente. Morfología/sintaxis siguen limitadas por recursos revisados y lookup/plantillas; contexto y pragmática dependen de recursos exactos; las relaciones dependen de anotaciones sintácticas explícitas. Ninguna capa se promueve sin revisión.

**Trabajo prioritario:** ampliar análisis generalizable por capa y variante con evidencia lingüística revisada; doble revisión independiente por unidad y adjudicación; ejecución en la API pública con recursos realmente aprobados; estados completos, parciales, no disponibles y abstención por fenómeno. No incrementar 0/30 ni 0/97 por compilación, conteo de ejemplos o un perfil ortográfico.

---

## 2026-12-05 — RUNTIME-30: tokenización morfológica verificada en 30 idiomas

**Ampliación de la cobertura funcional:** la suite morfológica recorre ahora los 30 idiomas base sin spans de tokens suministrados. Verifica **26 rutas de tokenización automática** para idiomas con separación por espacios y **4 rutas de segmentación por diccionario** para zh/ja/th/vi. Cada ruta hace lookup únicamente de la forma aprobada, conserva texto y spans UTF-16 de origen y no inventa lemas ni rasgos. La prueba se llama `morphology token lookup covers all 30 base languages with automatic or dictionary segmentation`.

**CI integral final del cambio:** [run 47498003227](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47498003227), workflow Área 1 `success`, commit probado `ad2c32f65885ada078756483771b0d1683984b06`: **2.264/2.264 pruebas aprobadas, 0 fallidas**; **9/9 controles suplementarios**; matriz Node.js 26 en **Windows, Ubuntu y macOS** aprobada. Build, auditoría de normalización Unicode, auditoría de 30 paquetes propios y verificación de muestras originales también terminaron correctamente.

**Cobertura de paquetes observada en la auditoría del mismo run:** 30 paquetes base; 97 variantes objetivo; 14 familias requeridas por variante (1.358 pares requeridos); 90 pares declarados y verificados por integridad; **0 aprobados por revisión independiente**; 1.268 pares ausentes/no verificados; 1.358 sin aprobación. Esto permite afirmar cobertura de inventario e integridad parcial, no preparación lingüística productiva.

Los pasos de consulta/adquisición externa, validación de textos de terceros y entrenamiento/perfiles quedaron `skipped`; no hubo adquisición ni entrenamiento en esta tanda.

**Aceptación lingüística:** continúa en **0/30 idiomas base y 0/97 variantes**. Las nuevas regresiones son fixtures sintéticos; no equivalen a validación humana, gold ni evaluación de adecuación cultural. Los recursos siguen fuera de aceptación productiva hasta revisión competente por idioma/variante y derechos.

---

## 2026-12-05 — RUNTIME-30: mejoras simultáneas en morfología, sintaxis, contexto, roles y pragmática

**Cambios funcionales en `main`:**
- **Morfología 0.8.0:** segmentación automática de tokens Unicode cuando no se pasan spans explícitos; preserva apóstrofos/guiones internos y offsets UTF-16. En zh/ja/th/vi se mantiene la segmentación por diccionario y coincidencia de formas aprobadas. No inventa lemas ni rasgos.
- **Sintaxis 0.3.0:** la búsqueda de plantillas normaliza solo grafemas `White_Space` a una clave de separador común (por ejemplo tabulación o espacio no separable frente al espacio normal). Remapea cada token al fragmento original; no generaliza árboles ni orden sintáctico.
- **Significado contextual 0.3.0:** las entradas pueden exigir `minimumScoreMargin` de 1 a 8. Si la ventaja del sentido mejor puntuado no alcanza el margen, el resultado queda ambiguo; evidencia insuficiente sigue siendo abstención.
- **Relaciones semánticas 0.3.0:** el lema del predicado se compara con Unicode full case folding sensible al locale; conserva texto, lema y spans de la anotación sintáctica. Se mantienen todas las lecturas de roles competidores.
- **Pragmática 0.4.0:** añade margen mínimo de evidencia para distinguir patrones competidores; si la ventaja no basta, no reconoce una intención. Se mantiene el rechazo de pistas duplicadas y agrupación de expresiones por case folding.
- **Integración documental 0.6.36:** versión actualizada para reflejar el nuevo contrato de las capas.

**Pruebas específicas y completas:** CI del commit `ed5c460d7c4c0faa5c4b4e48c3aaec4280784f51`, run `47497436323`: **288/288 pruebas específicas aprobadas, 0 fallidas**, más **9/9 controles de política**. En ese log pasaron expresamente la tokenización automática, los separadores Unicode, la comparación de lema predicativo, ambos umbrales de contexto y el margen pragmático.

CI integral del Área 1 en el commit `99612e05f96b6134f5a4cdea22ca3971dfb432d5`, run `47497643357`: workflow global `success`; compilación/type-check correctos; suite completa **2.263/2.263 aprobadas, 0 fallidas**; controles suplementarios **9/9**; Node.js 26 en Ubuntu, macOS y Windows aprobados. También concluyeron con éxito la auditoría de paquetes propios y la verificación de muestras originales. El preflight y todos los pasos de adquisición/entrenamiento externo quedaron `skipped`, de acuerdo con la política vigente.

**Resultado de auditoría de cobertura de paquetes (mismo run):** 30/30 paquetes base encontrados y scope completo; 97 variantes objetivo; 14 familias requeridas por variante (1.358 pares familia/variante requeridos); 90 pares declarados y con integridad verificada; **0 pares con revisión aprobada**; 1.268 pares ausentes/no verificados y 1.358 sin aprobación. Por tanto, la auditoría confirma inventario e integridad parcial, no cobertura lingüística productiva ni aceptación.

**Documentación técnica:**
- `docs/LANGUAGE_MORPHOLOGY_RUNTIME.md`
- `docs/LANGUAGE_SYNTAX_RUNTIME.md`
- `docs/LANGUAGE_SEMANTIC_CONTEXT_RUNTIME.md`
- `docs/LANGUAGE_SEMANTIC_RELATIONS_RUNTIME.md`
- `docs/LANGUAGE_PRAGMATICS_RUNTIME.md`
- `docs/LANGUAGE_INTERPRETATION_RECONCILIATION.md`

**Aceptación lingüística y límites:** las regresiones son sintéticas y acreditan contratos de ejecución, no comprensión real ni corrección lingüística. No constituyen revisión independiente, gold ni aceptación cultural. La aceptación lingüística continúa en **0/30 idiomas base y 0/97 variantes**. Los borradores permanecen fuera de manifiestos productivos hasta que exista revisión competente por idioma/variante y derechos.

**Fuentes externas:** esta tanda no adquirió texto externo ni entrenó modelos/perfiles. Se mantiene la autorización limitada a 30 fuentes CC0/dominio público exactas para validación temporal; sin entrenamiento, derivados ni incorporación al producto.

---

## 2026-12-05 — RUNTIME-30: validación integral después de las correcciones pragmáticas y semánticas

**CI integral confirmado:** Área 1 terminó en éxito en el commit `d02fdfa875cd782b33501f75691b2833a55a9210` (run `47496641638`). La suite principal ejecutó **2.256 pruebas aprobadas, 0 fallidas**, más **9/9 comprobaciones suplementarias**. La matriz Node.js 26 también aprobó en **Windows, macOS y Ubuntu**.

El log confirma, entre otros, los casos nuevos:
- Expresiones pragmáticas equivalentes por plegado Unicode preservadas como ambiguas.
- Rechazo de pistas contextuales repetidas por case folding (`secret` / `SECRET`).
- Dos roles semánticos compatibles con el mismo arco conservados como ambiguos.
- Reconciliación de las seis dimensiones para los 30 idiomas base y prueba de integración pública por los 30.

**Versiones vigentes en esta entrega:** pragmática 0.3.0; relaciones semánticas 0.2.0 / resultado schema 1.1.0 (filas JSONL 1.0.0); reconciliador 0.2.0; runtime documental 0.6.35.

**CI dedicado por capa:** se amplió `.github/workflows/area-1-cc0-test-corpus.yml` para ejecutar directamente las suites de morfología, sintaxis, concordancia morfosintáctica, significado contextual, relaciones semánticas y pragmática, además de runtime, reconciliación e integración 30 idiomas. También se añadieron los seis tests unitarios a los filtros `paths`. La ejecución del workflow ampliado pasó (run `47496765758`, commit `4f5c18b2df935ff02a754005616ec9ba15f77aa8`): **281/281 pruebas de capas y runtime aprobadas, 0 fallidas**, más **9/9 guardas de política**. El log confirma que corrieron directamente los seis archivos unitarios nuevos y que aprobaron tanto la agrupación de expresiones pragmáticas como el rechazo de pistas duplicadas y los roles semánticos competidores.

**Aceptación lingüística:** sigue en **0/30 bases y 0/97 variantes**. Las pruebas son técnicas/sintéticas; no sustituyen revisión independiente por hablantes competentes, gold adjudicado ni pruebas de adecuación cultural. No se promueven borradores a recursos activos.

**Textos externos:** la validación anterior de 30 textos se mantiene como prueba de ingestión/reconstrucción solamente. No se usa para entrenar ni para derivar recursos. Una nueva ejecución real sobre runtime 0.6.35 requiere su reporte dedicado; no se le atribuye todavía resultado.

---

## 2026-12-05 — RUNTIME-30: deduplicación de pistas pragmáticas

**Ajuste funcional adicional:** la carga de paquetes de pragmática ahora valida las pistas con el mismo plegado Unicode sensible al locale utilizado por la búsqueda. Rechaza pistas positivas/negativas equivalentes después del plegado, aunque difieran solo en mayúsculas/minúsculas; así evita que una misma evidencia se cuente dos veces para alcanzar `minimumEvidenceHits`. La capa semántica contextual ya aplicaba esta regla; ahora ambas capas mantienen el mismo criterio.

- Código: `src/language-pragmatics.ts` (motor pragmático 0.3.0).
- Prueba: `tests/language-pragmatics.test.mjs` — dos pistas `secret` / `SECRET` se rechazan como duplicadas.
- Runtime documental: 0.6.35.
- Documentación técnica actualizada en `docs/LANGUAGE_INTERPRETATION_RECONCILIATION.md`.

**CI:** el último pipeline integral verde anterior a este ajuste fue el run `47496406218`, commit `129c600dda399e345f8229f0125650f04d874a9b`: 2.255/2.255 pruebas, 0 fallidas; 9/9 controles suplementarios; build Node.js 26 en Windows, macOS y Ubuntu. Las regresiones de agrupación de expresiones pragmáticas y roles semánticos competidores estaban incluidas y pasaron. El test nuevo de deduplicación de pistas y el bump de versiones posteriores están pendientes de confirmación en el run del commit actual; no atribuirles todavía PASS.

**Límite de aceptación:** normalización, detección de ambigüedad, prevención del doble conteo y pruebas de contrato son avances de ingeniería. No certifican naturalidad pragmática, adecuación cultural, interpretación correcta de los 30 idiomas ni validación humana. La aceptación lingüística sigue en **0/30 idiomas base y 0/97 variantes**. Se mantiene sin cambios la política externa: textos autorizados solo para pruebas temporales, sin entrenamiento ni derivados.

---

## 2026-12-05 — RUNTIME-30: ambigüedad pragmática y roles semánticos competidores

**Desarrollo funcional simultáneo de las capas:**
- **Pragmática/idiomatismos:** `language-pragmatics.ts` agrupa las expresiones por su forma plegada con la regla Unicode sensible al locale. Dos expresiones que solo difieren en mayúsculas/minúsculas quedan como el mismo punto de búsqueda; todas las interpretaciones aprobadas siguen presentes y, con evidencia equivalente, el resultado queda `ambiguous` sin escoger por orden de archivo.
- **Relaciones semánticas:** `language-semantic-relations.ts` ya no toma solo el primer mapeo de rol para una dependencia. Conserva cada mapeo compatible con el UPOS del argumento. Si dos roles siguen siendo compatibles, ambos se informan como `mapping-ambiguous`, `supported=false`, y se incrementa `ambiguousRelationCount`; no se convierte la lectura en un hecho único.
- **Reconciliación transversal:** `language-interpretation-reconciliation.ts` incorpora `mapping-ambiguous` a los hallazgos de ambigüedad y mantiene el estado de interpretación parcial.
- **API documental:** la salida semántica pasa a schema 1.1.0 (las filas JSONL de entrada siguen en schema 1.0.0); motor semántico 0.2.0, reconciliador 0.2.0 y runtime documental 0.6.34.

**Pruebas nuevas:**
- `tests/language-pragmatics.test.mjs`: diferencia de capitalización con dos lecturas rivales; exige que ambas sobrevivan y que el resultado sea ambiguo.
- `tests/language-semantic-relations.test.mjs`: dos roles compatibles para el mismo arco; exige tres relaciones, una soportada y dos ambiguas, sin escoger la primera.
- `tests/language-interpretation-reconciliation.test.mjs`: confirma que el estado `mapping-ambiguous` llega al ledger unificado.
- `tests/language-document-runtime.test.mjs`: versión 0.6.34.

**CI verificado:** Área 1 terminó en éxito en commit `129c600dda399e345f8229f0125650f04d874a9b` (run `47496406218`): **2.255/2.255 pruebas aprobadas, 0 fallidas**, más **9/9 controles suplementarios**. El log marca como aprobadas la reconciliación para 30 idiomas, la prueba pública de las cinco capas existentes, y las dos nuevas pruebas de ambigüedad. Los jobs de build Node.js 26 en **Windows, macOS y Ubuntu** finalizaron todos con éxito. Las guardas de licencia/reference-only también pasaron en run `47496406242`.

**Alcance:** las nuevas pruebas son fixtures sintéticos de contrato. No equivalen a revisión nativa, gold lingüístico ni comprensión humana. Los borradores originales siguen fuera de manifiestos productivos hasta revisión competente por idioma/variante y derechos.

**Pendiente transversal:** aumentar cobertura aprobada de recursos morfológicos/sintácticos/contextuales/semánticos/pragmáticos, ampliar procesamiento de formas y estructuras no vistas y realizar evaluación independiente con adjudicación. La aceptación lingüística acreditada permanece en **0/30 idiomas base y 0/97 variantes**. No se incrementa por build, fixtures o pruebas de ingestión de texto real sin gold.

**Textos externos:** se mantiene la política vigente: allowlist exacta, uso temporal para test/validación, sin entrenamiento, anotaciones derivadas, perfiles, n-gramas ni incorporación al producto. La prueba de texto real anterior acredita solo ingestión/reconstrucción exacta; no se reinterpreta como comprensión. La prueba real sobre runtime 0.6.34 requiere su propio reporte final antes de atribuir cobertura a esta última versión.

**Documentación:** `docs/LANGUAGE_INTERPRETATION_RECONCILIATION.md`.

---

## 2026-12-05 — RUNTIME-30: reconciliación transversal de evidencia por oración

**Entrega de ingeniería integrada en `main`:** `src/language-interpretation-reconciliation.ts` añade una API tipada que reúne las salidas de morfología, sintaxis, relaciones morfosintácticas, significado contextual, roles semánticos y pragmática. El runtime documental expone el resultado mediante `interpretationProfiles` (motor documental 0.6.33).

**Comprobaciones implementadas:** variante exacta; offsets UTF-16; igualdad del texto fuente en tokens, sentidos, predicados, argumentos y expresiones; correspondencia de las capas con el mismo bloque/oración; cada arco gramatical debe coincidir con el árbol sintáctico exacto, y cada rol semántico con una dependencia real entre predicado y argumento; cobertura por dimensión; procedencia/licencia/revisión cuando existe; estados separados para evidencia consistente, ambigua, no verificada y conflictiva; abstención cuando el contexto no basta. Los desacuerdos no se resuelven por mayoría ni se inventan hechos.

**Pruebas añadidas/extendidas:**
- `tests/language-interpretation-reconciliation.test.mjs`: las seis dimensiones para los 30 códigos base, conflictos/ambigüedad/abstención/no verificado, spans desplazados, capas ausentes y arcos/árboles de dependencia incompatibles entre capas.
- `tests/language-document-multilayer-30-integration.test.mjs`: invoca la API pública `processLanguageDocument` para los 30 códigos base y comprueba el perfil unificado y su procedencia.
- `tests/language-document-runtime.test.mjs`: expectativas de versión ajustadas a 0.6.33.

**CI observado:** `RUNTIME-30 — reference-only policy and regression verification` finalizó con éxito en el commit `ea67c05a6ddf888c3c9434f0f11627a16348ad5f` (run `47495297926`): `npm test` terminó con **2.253/2.253 pruebas aprobadas y 0 fallidas**, más 9/9 comprobaciones suplementarias. El log confirma los casos nuevos de integración pública, reconciliación de seis capas para los 30 códigos, ambigüedad/abstención, y desajustes entre arcos gramaticales/semánticos y árboles sintácticos. El workflow específico pasó primero (run `47495426249`) y volvió a pasar tras la declaración de capacidad pública (run `47495626075`, commit `733a42c935c3b12a8915913ce985af7c6f4f1a67`): **158/158 regresiones sintéticas y 9/9 guardas de política**, incluidos los dos archivos nuevos y la capacidad `interpretationReconciliation`. El pipeline completo de Área 1 pasó en el commit `04866744811679670c0df361d7a8d2f34be5b3b3` (run `47495354524`): **Windows, macOS y Ubuntu con Node.js 26**, con suite completa y auditorías del área aprobadas. Tras el último cambio de test/API, la matriz de build Node.js 26 volvió a dar éxito en las tres plataformas (run `47495626158`); la tarea de suite principal de ese run fue cancelada por un commit posterior y no se cuenta como suite completa. **Prueba real temporal de ingestión/reconstrucción:** run `47494645020` (commit `ba161c6586b89e710a3973f53a6370a98e728497`) completado con éxito. Reportó 30/30 fuentes autorizadas adquiridas temporalmente, 479.970 puntos de código, 60 segmentos y reconstrucción exacta en 30/30. Licencias: 27 CC0-1.0, 2 dominio público EE. UU. vía Project Gutenberg y 1 escaneo de dominio público indonesio. Estados de runtime: 26 `complete`; 4 `partial` (zh, ja, vi, th) por cobertura de segmentación/lexical no generalizada. El reporte confirmó sin entrenamiento/modelos/perfiles/datos derivados, sin persistencia, impresión, subida ni incorporación del texto. **No ejecutó capas lingüísticas gold:** el script solo pasó `languageTag` y texto a `processLanguageDocument`, sin paquetes aprobados de morfología/sintaxis/semántica/pragmática. Por eso esta prueba confirma obtención temporal e ingestión/reconstrucción, no comprensión lingüística ni aceptación.

Una ejecución nueva con el runtime y reconciliador más recientes está activa (run `47495565675`, commit `c5a68266212d76240335e0dd455e1d94773117e8`); el paso de validación de textos aún no ha terminado, así que sus resultados no se suman ni se anticipan.

**Límite de aceptación:** esta integración y sus fixtures son pruebas sintéticas de software, no evaluación humana de idioma. La aceptación lingüística acreditada se mantiene en **0/30 idiomas base y 0/97 variantes**. No se incrementa por compilación, fixtures, ni por ejecutar textos externos no anotados como gold.

**Política de textos:** se conserva la corrección vigente inmediatamente debajo: solo las 30 fuentes exactas de la allowlist pueden procesarse temporalmente para pruebas/validación, sin entrenamiento, perfiles, n-gramas, datasets derivados ni incorporación al producto/biblioteca. La autorización no se amplía en esta entrega.

**Documentación técnica:** `docs/LANGUAGE_INTERPRETATION_RECONCILIATION.md`.

---

## 2026-12-05 — corrección del alcance: textos externos solo para pruebas/validación

**Corrección obligatoria del permiso:** el alcance autorizado por el propietario es únicamente usar las 30 fuentes CC0/dominio público de la allowlist, de forma temporal, para pruebas funcionales y validación del runtime. No se permite entrenamiento de modelos, perfiles estadísticos, n-gramas o datasets derivados, ni incorporación a la biblioteca/producto. Esta corrección sustituye cualquier entrada anterior de este documento que describa entrenamiento con esos textos.

- Se modificó el pipeline histórico `acquire-train-approved-literature-runtime30.mjs`: ahora solo adquiere cada fuente temporalmente, ejecuta el runtime en segmentos limitados, mide reconstrucción exacta y registra hashes/metadatos/métricas. No crea perfiles ni modelos ni persiste frases, OCR o texto.
- El PDF/imagenes del escaneo indonesio se procesan en directorio temporal privado y se eliminan al terminar la fuente. El resto de texto se mantiene en memoria y se descarta al finalizar la prueba.
- La allowlist mantiene las mismas 30 fuentes, pero ahora declara `trainingAllowed=false`, `modelCreationAllowed=false`, `derivedProfileCreationAllowed=false`, `productIncorporationAllowed=false`, `functionalTestingAllowed=true` y `runtimeValidationAllowed=true`.
- La prueba automatizada distingue ingestión/reconstrucción técnica de gold lingüístico. La aceptación humana sigue 0/30 idiomas y 0/97 variantes.
- Las ejecuciones del antiguo workflow de entrenamiento que permanezcan queued/pending deben cancelarse manualmente desde GitHub Actions; no se reportarán como ejecutadas. El nuevo workflow reemplaza el contenido de esa ruta y no entrena ni publica artefactos.
- CI de esta corrección, commit e68338a: 2.247/2.247 pruebas RUNTIME-30 y 9/9 controles de permiso/procedencia success (#47493850517); matriz Node 26/Unicode success en Ubuntu, macOS y Windows (#47493850537). QA de paquetes propios e integración transversal (#47493850509) aún in_progress al corte. Workflow de textos reales (#47493850519) compiló y superó guardas, pero seguía ejecutando descarga temporal/validación; no afirmar 30/30 hasta su reporte. No extrapolar cifras de una versión anterior a la nueva política.

Archivos clave: `AGENTS.md`, `PROJECT_PERMISSIONS.md`, allowlist JSON, `external-corpus-policy.mjs`, script temporal de pruebas, sus tests y workflow RUNTIME-30.

---

## 2026-12-05 — RUNTIME-30: corrección de evidencia contextual, pragmática y validación del corte

**Rama:** main · **HEAD documentado:** a334aac887f102f0e7753f2f29b719e54a8a971d · **runtime:** schema 1.2.0; sintaxis y morfología se mantienen conservadoras y basadas en recursos aprobados.

### Cambios funcionales ejecutados en paralelo
- **Morfología:** se mantuvieron lookup exacto, paradigmas y reglas explícitas de raíz; no se presentó como análisis morfológico general.
- **Sintaxis:** se mantuvieron los análisis por dependencias, constituyentes y relaciones de cláusulas, con offsets comprobables y abstención en estructuras no reconocidas; sigue pendiente un parser que generalice a oraciones no vistas.
- **Significado contextual:** se corrigió un fallo en cueEvidence. La búsqueda conservaba la primera coincidencia, pero devolvía null al no encontrar una segunda; ahora finaliza el recorrido con break y conserva la evidencia encontrada.
- **Relaciones semánticas:** se mantienen los roles semánticos vinculados a dependencias sintácticas verificadas y a evidencias morfológicas; no se inventan argumentos ni causalidad.
- **Ambigüedad/pragmática:** se aplicó la misma corrección de búsqueda de evidencia contextual; los casos ambiguos continúan sin decisión forzada y las expresiones/pragmática siguen limitadas a recursos revisados por locale.
- **Validación independiente:** el evaluador exige referencias distintas de revisores, adjudicación y paquete íntegro, y devuelve humanValidation=not-certified. La competencia/identidad real del hablante requiere auditoría externa; no se autoacredita.

### Adquisición y procedencia
- Política actual: OWNER-CC0-PD-TEST-VALIDATION-2026-12-05; las mismas 30 fuentes se permiten exclusivamente para pruebas funcionales/validación temporal. Entrenamiento/modelos/perfiles/datasets derivados e incorporación al producto quedan prohibidos.
- Se corrigió el reconocimiento de nombres bibliográficos Project Gutenberg para aceptar orden apellido/nombre e iniciales, sin rebajar las comprobaciones de título, idioma y declaración PD.
- El texto bruto/OCR no se sube a Git, logs ni artefactos CI. No se producen modelos, perfiles ni datos derivados; solo se conserva un reporte técnico con hashes, metadatos y métricas.
- **No se declara adquisición terminada en este corte.** El workflow dedicado de adquisición aprobada no produjo aquí un resultado verificado; las antiguas etapas Tatoeba, UD y Common Voice figuran como skipped y no fueron ejecutadas.

### Validación reproducible de CI
- Área 1, workflow [#47492327125](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47492327125), commit a334aac887f102f0e7753f2f29b719e54a8a971d: type-check/build y suite completa **2.246/2.246 PASS**, benchmark y comprobación de no-adquisición: success.
- Regresión sintética y política de fuentes, workflow [#47492327107](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47492327107): **151/151** pruebas sintéticas y **9/9** controles de licencia/procedencia: success.
- Matriz/runtime QA, workflow [#47492327218](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47492327218): Ubuntu, Windows y macOS con Node.js 26: success; auditoría de los 30 paquetes propios y muestras originales: success; preflight y etapas de adquisición de corpus legacy: skipped.
- Integración transversal [#47492327217](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47492327217): builds independientes de carpetas 1, 2 y 3, auditoría de 30 paquetes, verificación de muestras y ejecución de borradores sintéticos: success; las suites de carpetas 2 y 3 y la integración final estaban in_progress en el momento del registro. No atribuirles PASS hasta cerrar el workflow.

### Límites que permanecen
- **Aceptación lingüística gold:** 0/30 idiomas y 0/97 variantes; no hay revisión de hablantes competentes acreditada.
- El holdout de texto dentro de una obra, el perfil de caracteres, los fixtures sintéticos y la reconstrucción exacta del documento no prueban comprensión lingüística.
- Morfología y sintaxis aún dependen de entradas/reglas explícitas; zh/ja/th/vi requieren léxicos de segmentación aprobados por variante; significado, pragmática y relaciones dependen de recursos revisados exactos.
- No convertir CI verde o 30 rutas técnicas en porcentaje de idioma aceptado.

### Próximos pasos priorizados
1. Cerrar el workflow transversal #47492327217 y corregir cualquier fallo real antes de ampliar funcionalidad.
2. Ejecutar y auditar exclusivamente el workflow dedicado de pruebas de literatura CC0/PD; confirmar 30/30 pruebas de runtime, hashes y reconstrucción exacta. No entrenar ni crear perfiles/modelos. No contar el texto sin anotación como gold.
3. Preparar el paquete de revisión humana con guías y casos por fenómeno/variante; obtener dos revisiones competentes independientes y adjudicar desacuerdos.
4. Aumentar generalización morfológica y sintáctica con reglas/gramáticas revisadas por locale y evaluar en conjuntos separados no usados para preparación.
5. Ampliar pruebas contextuales, semánticas y pragmáticas con negativos, ambigüedad genuina, idiomatismos y métricas por idioma/variante.

Archivos funcionales: src/language-semantic-context.ts, src/language-pragmatics.ts, scripts/acquire-train-approved-literature-runtime30.mjs y tests/acquire-train-approved-literature-runtime30.test.mjs. Documentación operativa: docs/RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md y docs/EXTERNAL_CORPUS_TRAINING_POLICY.md.

---

## 2026-12-04 — RUNTIME-30: motor sintáctico y lote de candidatos trazables

**Runtime público:** schema `1.2.0` · engine `0.6.20` · **morfología:** engine `0.1.0` · **sintaxis:** engine `0.1.0`.

### Código integrado
- `src/language-syntax.ts` está conectado a `processLanguageDocument(input)` mediante `approvedSyntaxEntries` y `syntaxProfiles`.
- Soporta tres anotaciones explícitas: árboles de dependencias; spans de constituyentes con roles; relaciones entre cláusulas con conectores. Conserva ambigüedad, devuelve offsets UTF-16 absolutos y no inventa dependencias o tokens no anotados.
- El loader exige paquete propio verificado: familia y formato correctos, BCP-47 exacto, revisión aprobada, longitud y SHA-256 de los bytes. Los spans se ordenan por posición; acepta contención jerárquica y rechaza cruces parciales.
- La sintaxis es todavía **lookup exacto de oración**, no parser productivo general ni desambiguación contextual.

### Preparación de datos sin promoción
- Se añadió `scripts/prepare-runtime-syntax-candidates.mjs` para transformar las 60 anotaciones sintácticas base (2 por cada uno de los 30 idiomas) y 67 regionales (una por tag) a 127 candidatos con hash del archivo, hash de fila, número de línea, idioma, variante y datos de autoría/revisión.
- Comando de generación: `npm run prepare:runtime-syntax-candidates --prefix 1`. El JSONL generado queda en `data/own-language-packs/drafts/`.
- Las 127 anotaciones permanecen como candidatas: revisión de hablantes pendiente, revisión de derechos pendiente, gold 0, `packageIntegration: false` y `goldPromotion: false`. No se ha creado ni activado un paquete de sintaxis de producción.

### CI y aceptación
- Área 1 [workflow #47458358747](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47458358747), commit probado `6d68bb01698094f779a0e012603a944f72fe6a40`: **success** para type-check/build, auditoría Unicode, tablas de normalización, suite completa de Área 1 **2.122/2.122 PASS**, benchmark, auditoría de los 30 paquetes propios y verificación de muestras originales.
- Matriz Node.js 26: Ubuntu, Windows y macOS: **success**.
- Los pasos opcionales de descarga/adquisición de corpus externos quedaron omitidos en esta ejecución; no se cuentan como adquisición ni como validación lingüística.
- El commit posterior de documentación de Área 2 no modificó estos archivos RUNTIME-30; verificación del contenido en el HEAD actual de `main`.
- Estado lingüístico aceptado: continúa **0/30 idiomas y 0/97 variantes gold** en el último corte adjudicado. Los tests sintéticos miden integración y reglas estructurales, no corrección nativa.

### Próximos pasos
1. Generar el JSONL de candidatos y auditar su contenido y hashes.
2. Abrir revisión independiente nativa/regional y de derechos para cada candidato; adjudicar conflictos antes de promover.
3. Crear paquetes de sintaxis solo a partir de filas aceptadas, con manifest y SHA-256 verificados.
4. Implementar parsing productivo que generalice a oraciones no vistas, relaciones de cláusulas y roles semánticos; medir precisión por idioma/variante en gold independiente.
5. Desarrollar en paralelo adquisición semántica/contextual y pragmática para los 30 idiomas, sin tratar el lookup exacto como comprensión completa.

Referencias: [runtime sintáctico](docs/LANGUAGE_SYNTAX_RUNTIME.md), [runtime público](docs/LANGUAGE_DOCUMENT_RUNTIME.md), [plan de cinco capas](docs/RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md), [importador de candidatos](scripts/prepare-runtime-syntax-candidates.mjs), [bitácora](BITACORA_DE_DESARROLLO.md).

---

> **REGLA OPERATIVA VIGENTE — 2026-12-04:** RUNTIME-30, DATA-30 y COMPRENSIÓN-30 avanzan simultáneamente. Ningún gate de una carpeta impide iniciar o continuar el desarrollo independiente de otra. Los gates condicionan únicamente la aceptación de cada área y las integraciones que necesiten entradas concretas. Las instrucciones históricas secuenciales de este documento quedan sustituidas. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

## 2026-12-04 — RUNTIME-30: primer lookup morfológico integrado en la API pública

**Commit funcional:** `c17feaa19aaab20a4d7982cebd651b1cf2c48450` · **motor:** `0.6.19` · **schema runtime:** `1.1.0` · **schema de recurso morfológico:** `1.0.0` · **motor morfológico:** `0.1.0`.

- Se añadió `src/language-morphology.ts` y se conectó al pipeline público `processLanguageDocument(input)`. La salida por bloque está en `morphologyProfiles`.
- La primera capacidad ejecutable es lookup exacto de formas de superficie ya anotadas: devuelve lema, UPOS, FEATS, procedencia y spans UTF-16 absolutos.
- Las formas homógrafas conservan todos los análisis; las formas desconocidas permanecen como `unmatched`. No se adivina un lema por similitud.
- Se exige locale BCP-47 exacto; no se hereda silenciosamente entre variantes. Para zh/ja/th/vi, las formas aprobadas también pueden actuar como un diccionario conservador de segmentación por coincidencia máxima.
- **CI Área 1:** workflow [#47453166543](https://github.com/github.com/jmpixelapp-jpg/desarrollo/actions/runs/47453166543), commit `c17feaa19aaab20a4d7982cebd651b1cf2c48450`: type-check/build completados correctamente y suite **2.100/2.100 PASS**. Matrices Node.js 26 de Linux, Windows y macOS: success. Esta cifra corresponde a pruebas técnicas/sintéticas del contrato, no a aceptación gold.
- **Cobertura que demuestra esta tanda:** la API y el lookup tienen un recorrido de prueba para los 30 códigos base; no demuestra que haya un paquete morfológico de producción cargado para cada idioma ni precisión lingüística real.
- **Límites:** no genera paradigmas productivos, no sustituye un analizador morfológico completo, no ejecuta dependencias sintácticas ni desambiguación contextual, y no certifica la naturalidad de las formas.
- **Estado lingüístico:** aceptación gold sigue en **0/30 idiomas y 0/97 variantes** en el último corte adjudicado. Los fixtures son sintéticos y no cuentan como revisión humana.
- **Próximo trabajo prioritario:** carga segura de paquetes con manifiesto/licencia/hash verificables; después, recursos morfológicos reales por idioma/variante con revisión independiente y ampliación a sintaxis y significado contextual.

## DATA-180 — Área 2: firma Ed25519 vinculada al contenido real (4 de diciembre de 2026)

Se amplió el circuito DATA-30 en [Área 2](../2/docs/DATA_180_ED25519_CREATOR_ATTESTATION_AND_TRUST_STORE.md). La firma del creador ya no cubre solo su declaración: liga los metadatos de la declaración al identificador del recurso, familia, idioma/tag y SHA-256 exacto del archivo JSONL. La utilidad local firma con una clave Ed25519 privada que permanece fuera del repositorio; el trust store privado contiene únicamente claves públicas inscritas tras verificación independiente del responsable.

El importador privado valida la firma antes de escribir y el auditor la vuelve a comprobar después. Si cambian los bytes del manuscrito, la declaración, la clave o la vigencia, el slot queda bloqueado. Se añadieron pruebas de firma alterada, clave no confiada, reutilización entre recursos y cambio del JSONL después de firmar. También se corrigió el cargador del trust store para resolver rutas locales de forma segura.

**Límite de validación:** las ejecuciones de integración de esta tanda fueron canceladas por commits concurrentes; no se declara todavía PASS de DATA-180. La cobertura humana conocida sigue en **0/194 slots**; ningún texto sintético de prueba se cuenta como corpus humano. El trust store empieza vacío y necesita la primera clave pública real aprobada antes de poder recibir un manuscrito firmado.

**Próximos pasos:** (1) obtener CI final del build y suite de Área 2; (2) inscribir la primera clave pública de creador con verificación independiente; (3) recibir y auditar un escrito original firmado; (4) conseguir dos revisiones independientes y firmas de revisión; (5) repetir por idioma/tag/familia y mantener la aceptación integrada de COMPRENSIÓN-30 pendiente de entradas reales cuando corresponda; su desarrollo independiente continúa en paralelo.

Referencias: [DATA-178](../2/docs/DATA_178_DATA30_SIX_STEP_ACQUISITION_RUNBOOK.md), [DATA-179](../2/docs/DATA_179_HUMAN_AUTHORSHIP_DECLARATION_INTAKE_V2.md), [DATA-180](../2/docs/DATA_180_ED25519_CREATOR_ATTESTATION_AND_TRUST_STORE.md).

---

## 2026-12-04 — RUNTIME-30: cinco frentes lingüísticos formalizados

**Rama:** `main`. **Naturaleza de esta tanda:** documentación y definición de alcance; no se modificó código TypeScript ni se ejecutó CI.

### Avance documental ejecutado

- Se creó [RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md](docs/RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md), commit `d1c9d6448128d620893bd9c803c9e3aab4994c69`.
- Se actualizaron [RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md](RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md), [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md), [índice operativo](INDICE_OPERATIVO.md) y [bitácora](BITACORA_DE_DESARROLLO.md). Commits documentales de esta tanda:
  - `d9e48cd855061366e144e46015a39abf17d491a8` — `1/RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md`
  - `9d3d8cf344a12155aae343ad316701a984817bb5` — `ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md`
  - `ca2d21cfc04af064ebf6aa1ab8c64322624c788d` — `1/INDICE_OPERATIVO.md`
  - `4f7d07bac5ec227912cde27626e390f8a5c425ad` — `1/BITACORA_DE_DESARROLLO.md` (reordenación de la entrada al inicio)
  - `b107dd33b4b2f6c43b0460f90b779fddfc4c6c05` — `1/ESTADO_FASE_1_30_IDIOMAS.md` (registro nuevo al inicio)

### Cinco frentes establecidos

1. Comprensión morfológica y sintáctica completa.
2. Interpretación de significados según el contexto.
3. Relaciones gramaticales y semánticas.
4. Ambigüedad, expresiones idiomáticas, pragmática y matices culturales.
5. Validación lingüística independiente por hablantes competentes.

### Estado real: candidatos frente a capacidades integradas

- Ya existen 120 borradores morfosintácticos para las 30 bases, 134 borradores para los 67 tags regionales y un kit de intake/auditoría que contempla 1.284 espacios de revisión. Son artefactos candidatos; no acreditan un analizador morfosintáctico integrado ni revisiones humanas recibidas.
- Ya existen 180 entradas contextuales originales y lotes candidatos de pragmática. Permanecen fuera de los manifiestos activos; no acreditan desambiguación contextual ni interpretación pragmática integrada.
- La auditoría de `src/` no identificó todavía un recorrido público end-to-end que ejecute las cinco capas. Deben conectarse a `processLanguageDocument(input)` y probarse mediante integración, no solo con generadores o scripts.
- La aceptación lingüística gold del último corte verificado permanece en **0/30 idiomas y 0/97 variantes**. No inventar revisores, credenciales, consensos ni porcentajes.

### Límites, permisos y validación

- RUNTIME-30 cubre el análisis lingüístico local y contextual; la comprensión narrativa profunda (personajes, eventos, causalidad, cronologías, tramas y continuidad) permanece en COMPRENSIÓN-30.
- La política externa vigente es `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04`: se pueden adquirir y usar fuentes externas para entrenamiento/evaluación cuando el acceso sea lícito y la licencia/permisos cubran cada operación concreta. Verificar derechos del dataset y de los textos subyacentes, mantener manifiesto/hash/atribución y splits separados; poner en cuarentena lo incierto. Esta tanda no descargó material externo. Ver [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md) y [AGENTS.md](../AGENTS.md).
- Este cambio es documental. Typecheck/build/tests/CI quedan **no ejecutados** para esta tanda; no hay PASS nuevo que atribuir.

### Próximos pasos priorizados

1. Diseñar contratos TypeScript versionados para las cinco capas y la abstención.
2. Implementar un recorrido integrado mínimo en la API pública, con evidencia y offsets UTF-16.
3. Probar afirmativos, negativos, ambigüedad y abstención en los 30 idiomas; mantener las variantes sin evidencia como parciales.
4. Completar intake, revisiones independientes y adjudicación por idioma/variante.
5. Registrar cada implementación con commit, suites, plataformas y límites reales antes de elevar cualquier estado.

Se documentó el procedimiento DATA-30 en seis pasos en [DATA-178](../2/docs/DATA_178_DATA30_SIX_STEP_ACQUISITION_RUNBOOK.md) y la actualización del contrato en [DATA-179](../2/docs/DATA_179_HUMAN_AUTHORSHIP_DECLARATION_INTAKE_V2.md). El intake v2 (schema 0.2.0) separa una declaración humana del hecho de autenticar autoría: exige original humano, ausencia de asistencia de IA, referencia interna coincidente del creador, referencia de declaración y timestamp ISO-8601; la afirmación sigue sin autenticar hasta revisión y firmas.

Se conectaron el auditor, el CLI de persistencia, la cola de adquisición y el workflow para usar `2/.private-source-intake-v2`. La recepción con `--store-private-intake` ahora exige la declaración antes de escribir datos; el modo de análisis no persistente no queda forzado a fingir autoría humana.

**Verificación de Área 2 en CI:** el run [47448574069](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47448574069) registró build/typecheck de Área 2 success, preparación del workspace 30/97/194 success, auditoría de disponibilidad/integridad success, auditoría de calidad success, suite de Área 2 **1.239 passed / 0 failed** y auditoría del corpus de QA asistido por IA 30/97 success. El preflight informó **0 slots recibidos, 194 no recibidos, 0 completos y 0 bloqueados**; por tanto, no hay adquisición humana completa acreditada.

El job integral se canceló por concurrencia de commits posteriores y el build de Área 3 falló en esa ejecución; sus pasos posteriores se omitieron. Los checks de Área 2 descritos sí quedaron completados como success, pero no se declara success de integración interáreas. El trabajo externo quedó sujeto a la política vigente de referencia-only y no se reanudaron descargas de terceros.

**Próximos pasos:** recibir escritos originales humanos internos por los 97 tags y dos familias; auditar cada lote; resolver derechos, privacidad, integridad, Unicode y duplicaciones; reunir dos revisiones independientes y firmas Ed25519; mantener DATA-30/EXTRACT-30 y COMPRENSIÓN-30 sin promoción hasta cumplir los gates.

---

# Estado actualizado Fase 1 / RUNTIME-30 — corte 2026-12-04 · tanda de regresión 30/30


**Repositorio:** `jmpixelapp-jpg/desarrollo` · **Rama:** `main`  
**Runtime documental:** `0.6.18` · **Segmentador:** `0.4.12` / schema `1.1.0` · **Adaptador canónico:** `0.2.7` / schema `1.1.0` · **Lote documental:** schema `1.2.0` · **Análisis de puntuación:** schema `1.1.0` / política `0.2.8` · **UD profile schema:** `1.1.0`.

## DATA-179 — Área 2: recepción humana v2 y validación del circuito privado (4 de diciembre de 2026)


## RUNTIME-30 — benchmark de coste del adaptador de paquetes léxicos (2026-12-04)

**Implementación:** `1/bench/language-document-lexicon-package-runtime-benchmark.mjs`; `1/package.json` añade este benchmark a `npm run bench`. Commits de implementación: `e0ca2a1` (benchmark), `97f3779` (integración con npm bench), `d860a7c` (conteo de entradas por locale exacto) y `ac8f7fb` (marca de autoría sintética válida para el esquema).

### Método y resultados medidos

- Solo contenido sintético original del proyecto; fixture léxica alemana aprobada con 16 entradas para el tag exacto `de-DE`; sin corpus externo, red, ni persistencia de texto.
- Entorno de CI: Node.js `v22.23.5`, Linux; 7 iteraciones por tamaño. Se compara `processLanguageDocument` con la ruta completa del adaptador: preflight + validación del paquete y sus bytes + segunda pasada con entradas aprobadas.
- Resultados medidos en milisegundos:

| Documento (bytes) | Runtime directo mediana / p95 | Adaptador mediana / p95 | Sobrecoste mediano | Cociente / incremento |
|---:|---:|---:|---:|---:|
| 2.128 | 18,628 / 26,556 | 36,986 / 43,136 | +18,358 ms | 1,985× / +98,55 % |
| 16.416 | 97,140 / 102,520 | 217,993 / 229,116 | +120,853 ms | 2,244× / +124,41 % |
| 65.664 | 414,041 / 431,823 | 919,435 / 942,551 | +505,394 ms | 2,221× / +122,06 % |

La fixture aprobada cargó 16/16 entradas en los tres tamaños. Estas cifras son una línea base de un runner/ejecución, no una promesa de latencia de producción ni un umbral de aceptación. El resultado muestra que el preflight completo duplica aproximadamente el coste, por lo que la prioridad técnica siguiente es sustituirlo por una inspección ligera de estructura/locales y conservar una sola pasada lingüística completa.

### Validación CI de la tanda

- Workflow Área 1 [#47443171731](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47443171731), commit `ac8f7fb`: job principal completado `success`; `typecheck`, `build`, Unicode, suite y benchmarks aprobados.
- Suite de propiedad del proyecto: 201 suites; **2.096/2.096 PASS** (0 fallos, canceladas o omitidas). Guardas de política reference-only: **22/22 PASS**.
- Auditoría de paquetes propios y verificación de muestras originales de los 30 idiomas: `success`.
- Matriz Node.js 26: Ubuntu y Windows `success`; macOS seguía `queued` al corte documental. No declarar aún la matriz completa 3/3.
- Los pasos de adquisición/entrenamiento externo quedaron `skipped`, conforme a la política vigente.
- La integración transversal 1/2/3 no se declara aprobada: las ejecuciones disponibles fueron canceladas por commits concurrentes posteriores y deben volver a validarse en una ejecución no cancelada.

### Próximo paso

Optimizar el preflight del adaptador para no ejecutar la segmentación, las evidencias lingüísticas y el análisis de puntuación dos veces. Añadir pruebas de paridad de tags en documentos simples y mixtos, y repetir exactamente este benchmark antes/después. No reducir límites de bytes, checksums, doble revisión, aislamiento de locale ni estados `pending/unavailable/rejected`.

## RUNTIME-30 — regresión de no fuga con los 30 paquetes léxicos propios (2026-12-04)

**Implementación:** commit de código `d6548ef4669f8e8f39e90087057f9d5045ecb7cb` en `main`. Documentación actualizada en commits consecutivos `80e0dae` (especificación del adaptador), `dd16c18` (índice operativo) y `ce3e8fc` (README).

### Cambio realizado

- Se amplía `tests/own-language-lexicon-real-packages.test.mjs`: después de comprobar los manifiestos y recursos JSONL propios, el test ejecuta `processLanguageDocumentWithApprovedLexiconPackages` una vez para cada uno de los 30 idiomas base del registro.
- Cada ejecución usa únicamente un texto sintético del proyecto y el manifiesto real de ese idioma. Los paquetes tienen revisión léxica `pending`; se envían deliberadamente `assets: []` para comprobar que el cargador detiene la operación en la puerta de revisión, antes de requerir o exponer bytes.
- Las 30 iteraciones exigen documento existente con reconstrucción exacta, locale declarado exacto, un paquete suministrado, estado `pending`, cero paquetes cargados, `loadedEntryCount: 0`, cero entradas por variante y estado general `partial`.
- La prueba recorre los 30 manifiestos reales; no altera sus bytes, hashes, manifiestos ni recibos y no promueve borradores.
- Es una regresión de aislamiento/seguridad de la integración, **no** una validación de corrección lingüística nativa, no habilita los 30 léxicos y no cambia la aceptación gold (continúa 0/30 idiomas y 0/97 variantes).

### Archivos documentados

- `1/tests/own-language-lexicon-real-packages.test.mjs`
- `1/docs/APPROVED_LEXICON_PACKAGE_RUNTIME.md`
- `1/INDICE_OPERATIVO.md`
- `1/README.md`
- Este registro maestro.

### Validación observada en el commit de código

- Área 1 workflow [#47442471325](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47442471325), commit `d6548ef`, terminó `success`.
- Pasaron `typecheck`, `build`, auditoría de normalización Unicode, verificación de tablas Unicode, suite completa de Área 1 más benchmarks, auditoría de los 30 paquetes propios y verificación de muestras originales (30 idiomas).
- Matriz Node.js 26: Linux, macOS y Windows terminaron `success` en sus pasos de compilación, auditoría Unicode y conformidad multilingüe.
- La suite completa de Área 1 terminó `success`; el resumen de jobs consultado no expuso el conteo total de subtests de esa ejecución, por lo que no se atribuye un nuevo total numérico aquí.
- El workflow de adquisición/entrenamiento externo [#47442471471](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47442471471) terminó `skipped`. Los pasos heredados de adquisición/entrenamiento del workflow Área 1 también fueron `skipped`, conforme a la política reference-only que estaba vigente en ese corte; esa prohibición general quedó supersedida el 2026-12-06 por PROJECT_PERMISSIONS, mientras los guards específicos de RUNTIME-30 siguen aplicando a sus pipelines.
- La integración transversal [#47442471281](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47442471281) se inició con el commit de código, pero los cambios documentales posteriores dispararon nuevas ejecuciones y pudieron cancelar la anterior. No se atribuye un resultado `success` a ese workflow; consultar la ejecución más reciente en Actions antes de declarar integración transversal aprobada.

### Límites y próximos pasos priorizados

1. Medir la sobrecarga de la doble pasada del adaptador con documentos sintéticos pequeños, medianos y grandes; informar medianas/percentiles y bytes procesados, sin fijar un umbral sin línea base.
2. Ejecutar la integración transversal actual y registrar el estado final real de build/suites/contratos.
3. Mantener cerrados los paquetes `pending`; esperar dos revisiones nativas independientes y evidencia por variante antes de activar entradas.
4. Mantener zh/ja/th/vi en `unclassified/partial` cuando no exista paquete léxico aprobado para la variante exacta.
5. Continuar morfología, sintaxis, cláusulas, diálogo y detección calibrada con abstención, usando recursos originales/sintéticos y corpus externos admitidos cuando los derechos de la fuente cubran la operación, manteniendo la aceptación gold separada de la cobertura técnica.

**Permisos y procedencia:** no se descargó, importó ni usó corpus externo. La prueba utiliza manifiestos propios preexistentes y texto sintético creado para el proyecto. La política `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` estuvo vigente en ese corte y quedó supersedida como prohibición general el 2026-12-06; ver PROJECT_PERMISSIONS.md. Este registro confirma únicamente que aquella ejecución no descargó ni utilizó corpus externos.

## RUNTIME-30 — adaptador de paquetes léxicos verificados 1.0.0 — VALIDADO (2026-12-04)

**Commits:** adaptador inicial `56f3ab8dd05bfed56b23fbf71057a0fbcc751d35`; corrección de exportaciones y narrowing TypeScript `b902c39f304a7a542235f16c972c9e2c65f75c1f`; fixture de variantes corregido `a6851a715b985a652a83e1ee23b76dc1dfd88228`. El `main` actual también conserva los cambios concurrentes de lectura contextual de Área 3.

### Cambios funcionales

- Se añade `processLanguageDocumentWithApprovedLexiconPackages`, adaptador asíncrono entre el cargador verificado de paquetes léxicos y el runtime documental.
- El preflight obtiene los tags canónicos que aparecen realmente en los bloques; solo admite un paquete por variante declarada y rechaza tags desconocidos, duplicados o no presentes.
- Solo incorpora `entries` si `loadApprovedLanguageLexiconFromPackage` devuelve `loaded`. Los estados `pending/unavailable/rejected/not-supplied` se conservan en `lexiconCoverage.byVariant` y nunca entregan lemas al segmentador.
- Los documentos mixtos pueden aplicar un paquete aprobado a una variante y mantener `partial` en los bloques sin léxico aprobado; no hay fallback silencioso entre variantes.
- Límites: 97 variantes/paquetes, 256 assets por paquete, 32 MiB de bytes capturados por operación y 50.000 entradas combinadas. Carga secuencial para acotar memoria.
- Archivos: `src/language-document-lexicon-package-runtime.ts`, `src/index.ts`, `tests/language-document-lexicon-package-runtime.test.mjs`, `docs/APPROVED_LEXICON_PACKAGE_RUNTIME.md`, `README.md`.
- La operación realiza preflight y una segunda pasada cuando hay entradas aprobadas que aplicar. La sobrecarga de esta doble pasada queda pendiente de medición con benchmarks multilingües específicos.
- No se agregaron lemas ni se modificaron manifiestos reales; los paquetes existentes con revisión pendiente continúan sin activarse.

### Validación observada

- **Área 1:** workflow [#47439629467](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439629467), commit `a6851a715b985a652a83e1ee23b76dc1dfd88228`, `success`: type-check/build, suite completa **2.096/2.096 PASS**, benchmark de lector/agrupación PASS, guard de política reference-only **22/22 PASS**, auditoría de paquetes propios y verificación de muestras originales **30 idiomas / 90 muestras PASS**.
- En esa suite pasaron los casos del adaptador: paquete aprobado, documento mixto con locale CJK sin paquete, paquete pendiente sin fuga de entradas, duplicados, variante no declarada, entradas manuales prohibidas, tag no catalogado y presupuesto de bytes.
- **Node.js 26:** Ubuntu **316/316**, Windows **316/316** y macOS **316/316 PASS**, incluidos type-check/build, auditoría Unicode y conformidad multilingüe.
- **Integración transversal:** workflow [#47439817538](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439817538), commit `11d52474fc9fca7277a5decbfaefaeca18b1f570`, quedó `cancelled` por concurrencia de cambios después de ejecutar los pasos sustantivos. Todos esos pasos terminaron `success`: build de Áreas 1/2/3; auditoría de 30 paquetes; verificación de muestras originales; ingestión de recursos propios en Área 2; análisis de borradores sintéticos de 30 idiomas; Área 1 **2.096/2.096**; Área 2 **1.235/1.235**; auditoría QA **30/97**; Área 3 **2.661/2.661**; contratos reales **23/23 PASS**. El workflow global cancelado no se presenta como `success`.
- La integración específica Área 2–3 [#47439817511](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439817511) terminó `success`.
- El workflow focalizado de regresiones y política [#47439353889](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439353889), commit `b902c39f304a7a542235f16c972c9e2c65f75c1f`, terminó `success`: regresiones sintéticas **151/151 PASS** y guards **22/22 PASS**.
- Adquisición/entrenamiento externo [#47439629455](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439629455) quedó `skipped`; no se descargaron ni entrenaron corpus externos. La auditoría de muestras informó `allNativeReviewsPending: true` y `empiricalCorpusCount: 0`.

### Límites y próximos pasos

1. Medir la sobrecarga de la doble pasada con documentos mixtos pequeños, medianos y grandes; optimizar sin compartir evidencia entre revisiones ni variantes.
2. Añadir una regresión que recorra los 30 manifiestos propios reales y compruebe que cada paquete pendiente permanece `pending`, sin filtrar entradas.
3. Esperar dos revisiones humanas independientes y evidencia por variante antes de activar cualquier léxico real. Los recibos actuales no se modificaron.
4. Mantener la segmentación zh/ja/th/vi como `unclassified/partial` cuando no exista paquete exacto aprobado.
5. Continuar con morfología, sintaxis y detección calibrada con abstención. La aceptación gold sigue separada de la cobertura técnica; no se incrementa por estas pruebas.

## RUNTIME-30 0.6.18 — puerta estricta de cobertura de los 30 idiomas (2026-12-04)

**Commits de implementación:** `3c2d7d7e4fb96fd88e229487de6a13701a9ce356` (API, pruebas y especificación) y `c671f6ae057ae2d4b73bc34e0997c82cb7514ab8` (corrección de dos expectativas de versión antiguas). Las validaciones de este corte ejecutaron `c671f6ae057ae2d4b73bc34e0997c82cb7514ab8`.

### Cambios ejecutados

- `language-document-runtime.ts` pasa a motor **0.6.18** y schema de lote **1.2.0**.
- `processLanguageDocumentBatch(documents, options?)` incorpora `coveragePolicy`:
  - `submitted-documents` (predeterminada): mantiene compatibilidad con lotes parciales y permite repetir idiomas. `coveragePolicySatisfied` es true si ningún documento fue rechazado ni quedó no disponible.
  - `all-30-base-languages-exactly-once`: exige 30 documentos procesados y exactamente una representación exitosa/parcial de cada uno de los 30 idiomas base.
- La cobertura de lote expone `duplicateBaseLanguages` además de los idiomas procesados y faltantes. Las opciones desconocidas y políticas no admitidas se rechazan, no se ignoran.
- La puerta estricta preserva los resultados individuales si la matriz está incompleta; informa `coveragePolicySatisfied: false` y `status: partial` sin descartar los documentos que sí se procesaron.
- `coveragePolicySatisfied` mide **cobertura de ejecución**, no calidad lingüística. La matriz puede estar satisfecha y el lote permanecer `partial` cuando un idioma conserva limitaciones léxicas, como zh/ja/th/vi sin léxico propio aprobado.
- Se exportan los nuevos tipos de política/opciones desde `src/index.ts`. Se añadieron regresiones de matriz completa, duplicados/faltantes, lote de un idioma por defecto y rechazo de opciones inválidas.
- No se agregaron corpus, léxicos, perfiles ni modelos externos; tampoco se elevaron estados de aprobación nativa.

### Archivos actualizados

- `src/language-document-runtime.ts`
- `src/index.ts`
- `tests/language-document-runtime.test.mjs`
- `docs/LANGUAGE_DOCUMENT_RUNTIME.md`
- `README.md`
- Este registro maestro y el índice operativo.

### Validación observada

- **Regresiones focalizadas:** workflow [#47437237886](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47437237886), commit `c671f6ae057ae2d4b73bc34e0997c82cb7514ab8`, `success`: build/type-check y guards reference-only **22/22 PASS**; regresiones sintéticas RUNTIME-30 **151/151 PASS**.
- **Área 1:** workflow [#47437237939](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47437237939), mismo commit. El job principal finalizó `success`: build/type-check, suite completa **2.088/2.088 PASS**, benchmarks, auditoría de los 30 paquetes propios y verificación de muestras propias **30 idiomas / 90 muestras (3 por idioma) PASS**.
- **Node.js 26:** Ubuntu **316/316 PASS** y Windows **316/316 PASS**, incluidos build/type-check y conformidad Unicode. macOS permanece `queued`; el workflow Área 1 agregado sigue `queued` por ese job. No se cuenta macOS como aprobado.
- **Integración transversal:** workflow [#47437238110](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47437238110), mismo commit, `success`: Área 1 **2.088/2.088**, Área 2 **1.235/1.235**, Área 3 **2.655/2.655** y contratos reales **23/23 PASS**. Compilaciones de las tres áreas, análisis sintético multilingüe, auditoría de los paquetes propios y verificación de recursos QA originales completados.
- **Entrenamiento/adquisición externa:** workflow de entrenamiento autorizado [#47437237909](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47437237909) quedó `skipped`. Los pasos de adquisición, descarga, importación y entrenamiento del workflow de Área 1 también quedaron `skipped`. Se mantuvo la política vigente reference-only.

### Límites que siguen vigentes

- **30/30** en la política estricta significa una ejecución estructurada por cada idioma base declarado; no equivale a precisión nativa, aceptación gold ni cobertura regional 97/97.
- La cobertura de palabras en 26 bases sigue siendo `orthographic-candidate / candidate-only`; no se afirma morfología ni cobertura exhaustiva de compuestos.
- **zh, ja, th y vi** continúan `no-approved-lexicon / unclassified` sin léxico propio aprobado para la variante exacta; sus documentos pueden quedar `partial`.
- Aceptación lingüística gold permanece en **0/30 idiomas y 0/97 variantes**; no se inventan revisiones nativas ni aprobaciones.
- La detección automática de idioma/variante no está implementada/calibrada; los documentos deben declarar su `languageTag`. Morfología, sintaxis, cláusulas, diálogo y paridad Android WebView/Electron siguen pendientes.
- La matriz macOS Node.js 26 continúa en cola en el último corte y no se cuenta como PASS.

### Próximos pasos priorizados

1. **Cerrar la matriz macOS:** obtener un resultado Node.js 26 y registrar su conteo; la aceptación de Linux/Windows no sustituye ese job.
2. **Léxicos propios zh/ja/th/vi:** ampliar cobertura por variante exacta; exigir dos revisiones independientes y evidencia antes de promover cualquier entrada.
3. **Calidad de las otras 26 bases:** medir candidatos, compuestos y errores con muestras originales; preparar revisión nativa antes de convertir candidatos en léxico aprobado.
4. **Variantes 97/97:** ampliar políticas y pruebas por tag BCP 47 exacto sin confundir herencia de base con reglas regionales revisadas.
5. **Capas lingüísticas superiores:** diseñar/implementar detección calibrada con abstención, morfología, cláusulas, sintaxis, citas y diálogo mediante pruebas propias.
6. **Paridad de ejecución:** ejecutar los mismos fixtures originales/sintéticos en Node.js, navegador, Android WebView y Electron.
7. Mantener el registro maestro actualizado después de cada tanda; no elevar porcentajes ni estados gold por compilación o cobertura técnica.

## Registro obligatorio y avance RUNTIME-30 — cobertura léxica por locale y lote (2026-12-04)

**Norma permanente:** cada tanda debe actualizar este documento con cambios, archivos, versiones, validaciones, límites y próximos pasos. La regla está formalizada en [PROGRESS_RECORDING_STANDARD.md](docs/PROGRESS_RECORDING_STANDARD.md) y es obligatoria en [AGENTS.md](../AGENTS.md). No se cierra una tanda con avances documentados solamente en la conversación.

### Cambios ejecutados

- `language-segmenter.ts` 0.4.12 (schema 1.1.0) incorpora `lexicalCoverage`: estrategia/estado agregado y métricas `byLocale` para palabras candidatas, corridas léxicas no clasificadas y entradas de léxico aprobado.
- Estrategias: `orthographic-candidate`, `approved-first-party-lexicon`, `no-approved-lexicon`. Estados: `candidate-only`, `covered`, `partial`, `unclassified`, `no-lexical-content`, `mixed` y `not-applicable`.
- `canonical-document-language-segmentation.ts` 0.2.7 (schema 1.1.0) propaga la cobertura por bloque. La granularidad de palabra la incluye; las que no aplican la exponen como `not-applicable`.
- `language-document-runtime.ts` 0.6.17 (batch schema 1.1.0) agrega `lexicalCoverage` en `processLanguageDocumentBatch`, con resumen global y `byBaseLanguage`. Informa documentos, combinaciones documento-bloque-locale, candidatos, corridas no clasificadas y usos de entradas aprobadas (`approvedLexiconEntryUses`).
- El test del lote ejecuta las 30 bases en una llamada: **26** quedan en `orthographic-candidate / candidate-only`; **zh, ja, th y vi** quedan en `no-approved-lexicon / unclassified` sin léxico aprobado. El resumen global es `mixed`. También prueba aislamiento de documentos rechazados y lotes vacíos.
- No se añadieron entradas de diccionario ni se aprobaron léxicos. Esta telemetría no mide precisión gold ni aceptación nativa.

### Archivos y especificaciones

- [Segmentador](src/language-segmenter.ts) y [pruebas](tests/language-segmenter.test.mjs).
- [Adaptador canónico](src/canonical-document-language-segmentation.ts) y [pruebas](tests/canonical-document-language-segmentation.test.mjs).
- [Runtime documental/lotes](src/language-document-runtime.ts) y [pruebas](tests/language-document-runtime.test.mjs).
- [Exportaciones públicas](src/index.ts).
- [Especificación del segmentador](docs/LANGUAGE_SEGMENTER.md) y [especificación del runtime](docs/LANGUAGE_DOCUMENT_RUNTIME.md).

### Validación observada

- **Área 1 workflow #47306233158**, commit validado `3f0420dbc8883bafb0fd4dc5e21404581d9e7266`: build/type-check PASS; suite completa **2.085/2.085 PASS**; benchmarks PASS; auditoría de paquetes originales y verificación de muestras originales PASS.
- Pasó en esa suite el test `RUNTIME-30 ejecuta los 30 idiomas base en un lote ordenado y expone cobertura honesta` (test #683 en el log).
- **Node.js 26:** Ubuntu **313/313 PASS** y Windows **313/313 PASS**. macOS estaba `queued` en la última observación; no se contabiliza como aprobado.
- **Regresiones sintéticas y hard-stops #47306233098:** build PASS, regresiones propias **148/148 PASS** y controles reference-only **22/22 PASS**.
- La integración transversal #47306233108 quedó `cancelled` por concurrencia de cambios. No se cuenta como integración aprobada; debe repetirse en un commit estable de `main`.
- Los pasos de adquisición, descarga, importación, preparación y entrenamiento externo quedaron `skipped`. Prevalece la política reference-only: no se descargan ni conservan corpus, no se usan textos externos como fixtures (ni en memoria), no se entrena con ellos y no se incorporan al producto.

### Límites abiertos

- **30/30** acredita ejecución técnica con fixtures propios/sintéticos, no aceptación lingüística nativa/gold.
- Las 26 bases con separación por espacios informan candidatos ortográficos; no se afirma que la segmentación sea morfológica ni exhaustiva.
- Chino, japonés, tailandés y vietnamita necesitan léxicos propios aprobados para variantes concretas; sin ellos, el motor preserva secuencias desconocidas y declara `unclassified/partial`.
- La detección automática de idioma no está implementada/calibrada; el locale se declara por el llamador.
- Cobertura de variantes regionales, aceptación nativa, morfología, sintaxis, cláusulas, diálogo y paridad Android WebView/Electron siguen abiertos.

### Próximos pasos priorizados

1. **Cerrar la matriz pendiente:** ejecutar/confirmar macOS Node.js 26 y registrar el conteo exacto. Repetir la integración transversal en un commit estable de `main`; las ejecuciones canceladas no son PASS.
2. **Léxicos propios zh/ja/th/vi:** ampliar borradores por variante exacta, verificar cobertura/colisiones y preparar revisión independiente por hablantes competentes. No marcar entradas como aprobadas sin dos revisiones distintas y evidencia.
3. **Calidad de las otras 26 bases:** medir cobertura de tokens y compuestos; pasar gradualmente de `candidate-only` a léxico aprobado donde corresponda, sin confundir espacios con palabras ni fragmentar por subcadenas.
4. **Variantes:** revisar las 97 etiquetas catalogadas y separar compatibilidad técnica de calidad lingüística por locale.
5. **Capas superiores:** especificar y probar morfología, sintaxis, límites de cláusula, citas y diálogo donde lo requiera el producto; implementar detección automática calibrada con abstención.
6. **Paridad:** probar el mismo corpus sintético propio en navegador, Android WebView y Electron, además de Node.js.
7. **Registro permanente:** añadir una entrada al principio del estado maestro después de cada tanda, con pruebas y próximos pasos actualizados.

## RUNTIME-30 0.6.17 — agregación de cobertura léxica por lote (2026-12-04)

- Se corrige el agregador de `processLanguageDocumentBatch`: acumula `locale.approvedLexiconEntryCount` (campo emitido por la segmentación local) al producir `approvedLexiconEntryUses` en el resultado de lote. Evita sumar una propiedad inexistente y mantiene la distinción entre número de entradas disponibles y usos observados por bloque/locale.
- No introduce nuevas entradas léxicas ni cambia el estado de aprobación de los diccionarios. Las métricas siguen describiendo candidatos y usos, no precisión gold.
- **CI 0.6.17:** [workflow Área 1 #47306233158](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47306233158), commit `3f0420dbc8883bafb0fd4dc5e21404581d9e7266`: build/type-check PASS; suite completa **2.085/2.085 PASS**; guard reference-only **22/22 PASS**; benchmarks, auditoría de paquetes propios y verificación de muestras originales PASS. Matriz Node.js 26: Ubuntu y Windows **313/313 PASS** cada uno; macOS seguía en cola al registrar este corte. Los pasos de descarga/adquisición/preparación/entrenamiento de corpus externo quedaron omitidos.

## RUNTIME-30 0.6.16 — auditoría bidi con propiedad UCD 18.0.0 (2026-12-04)

- Se elimina la expresión `\\p{Bidi_Control}` del host y se usa la propiedad versionada en `PropList.txt`: **12 code points en 4 rangos** (U+061C, U+200E–U+200F, U+202A–U+202E, U+2066–U+2069).
- `unicode-text-properties.ts` expone `isUnicodeBidiControlCodePoint`; el perfil por bloque consulta la tabla antes de contabilizar los controles explícitos. Se conservan el análisis structural-only, offsets UTF-16 y la limitación no-UAX #9/no-rendering.
- Generador y pruebas comparan la propiedad completa contra el PropList versionado, y cubren los 12 controles y controles cercanos que no pertenecen al conjunto. **Validado por CI de RUNTIME-30 0.6.17** (suite global y matriz parcial descritas arriba).

## RUNTIME-30 0.6.15 — propiedades ortográficas propias, Unicode 18.0.0 (2026-12-04)

- Se sustituyen clasificadores Unicode del host en tokenización, validación de léxico, puntuación y evidencia lingüística por tablas UCD 18.0.0: marcas **2.580/333**, números **2.247/148**, puntuación **860/200**, símbolos **8.760/245**, divisas **67/21**, cierres Pe/Pf **88/87** y White_Space **25/10** (code points/rangos).
- Los separadores decimal/agrupación requieren dígitos Unicode Nd en ambos lados. Los caracteres Nl/No no activan separadores numéricos. Texto fuente y offsets UTF-16 se conservan.
- Generador reproducible y pruebas de cobertura exacta desde UnicodeData/PropList; fixtures propios. La eliminación de marcas aplica NFD mediante el normalizador canónico propio Unicode 18.0.0 y luego filtra la tabla Mark; claves comparativas pueden ignorar diacríticos precompuestos o descompuestos sin modificar la grafía fuente.
- **CI 0.6.15:** [workflow Área 1 #47304096940](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47304096940), ejecución en commit `696470e483408633195e2bf5562da85bfecf9af1`: build/type-check PASS; suite completa **2.083/2.083 PASS**; guard reference-only **22/22 PASS**; benchmarks, auditoría de los 30 paquetes propios y verificación de muestras originales PASS. Matriz Node.js 26: Ubuntu y Windows **312/312 PASS** cada uno; macOS seguía en cola al registrar el corte. Todos los pasos de descarga/adquisición/entrenamiento de corpus externo quedaron omitidos.

## RUNTIME-30 0.6.14 — letras y escrituras propias, Unicode 18.0.0 (2026-12-04)

- Se sustituyen `\\p{Letter}` y las 13 expresiones `\\p{Script=...}` por tablas generadas desde `UnicodeData.txt` y `Scripts.txt` del UCD versionado. Los rangos First/Last se expanden como intervalos reales antes de comprimir.
- Cobertura: **158.172 code points Letter / 694 rangos**, más **249 rangos** para las 13 escrituras del perfil. La búsqueda binaria no depende de ICU ni de la versión Unicode del host. Los otros scripts conservan su conteo de letras como no clasificado; no se infiere idioma.
- Se añade generador reproducible, verificación de la cobertura completa y fixtures sintéticos para las 13 escrituras. Los datos no introducen corpus o textos externos.
- **CI 0.6.14:** [workflow Área 1 #47301101936](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47301101936), validación de la implementación y el test de versión en commit `4c4882ab1a8baee53cbed68a657f8efbb6071243`: type-check/build PASS; suite completa **2.074/2.074 PASS**; guard reference-only **22/22 PASS**; benchmarks, auditoría de paquetes propios y verificación de muestras originales PASS. Matriz Node.js 26: Ubuntu y Windows PASS, con **308/308 pruebas en cada host**; macOS seguía en cola al registrar este corte.


## RUNTIME-30 0.6.13 — clasificación Nd project-owned, Unicode 18.0.0 (2026-12-04)

- Se reemplaza el regex `\\p{Nd}` del host por una tabla propia de **72 rangos y 770 code points**, reproducida desde `UnicodeData.txt` Unicode 18.0.0 ya fijado en el repositorio. La búsqueda de pertenencia es binaria y no depende de la versión Unicode del runtime del sistema.
- Nuevo generador reproducible y pruebas para toda la propiedad Nd de Unicode 18.0.0, incluidas cifras suplementarias. Los tests excluyen Nl/No como tokens numéricos y verifican diez grupos de escritura y el pipeline de las 30 lenguas.
- Fixtures propios/sintéticos; no se incorporan textos, diccionarios ni corpus externos.
- **CI focalizada 0.6.12:** las regresiones sintéticas terminaron **145/145 PASS**, guard de referencia **22/22 PASS**, build correcto; matriz Node.js 26 con Ubuntu y Windows PASS, macOS pendiente. Esta validación precede al cambio de tabla Unicode 0.6.13 y no lo certifica.
- **CI 0.6.13:** [workflow Área 1 #47299855036](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47299855036), commit `a6daa7038b9b3c126968ebc2abc8b005918f8046`: type-check/build PASS; suite completa **2.071/2.071 PASS**; guard de política reference-only **22/22 PASS**; benchmarks, auditoría de los 30 paquetes y verificación de muestras originales PASS. La matriz Node.js 26 de Ubuntu y Windows PASS; macOS seguía en cola al registrar esta actualización.


## RUNTIME-30 0.6.12 — clasificación numérica Unicode Nd (2026-12-04)

- El tokenizador cambia de la categoría general `Number` a `Nd` (`Decimal_Number`) para construir tokens `number`. Los numerales de categoría `Nl` y `No` dejan de agruparse como cifras decimales y permanecen visibles como `other`.
- Prueba unitaria con dígitos latinos y matemáticos suplementarios; regresión pública para las 30 bases con cifras latinas, arábigo-índicas, persas, devanagari, bengalí, tailandesas, tamiles, fullwidth y matemáticas suplementarias, además de numerales romanos, superíndices, fracciones y números encerrados.
- Se preservan texto fuente y offsets UTF-16 absolutos. Los fixtures son sintéticos originales; las referencias Unicode UAX #44 y CLDR UTS #35 se consultaron únicamente como material de estudio.
- **CI Área 1:** pendiente de ejecución para este commit; no se contabiliza como validado hasta que termine el workflow.
- **Alcance:** clasificación decimal ortográfica; no equivale a parsing numérico completo, matemáticas, numerales escritos con palabras, ni certificación gold de los 30 idiomas.




## RUNTIME-30 0.6.11 — auditoría de delimitadores por locale (2026-12-04)

- El analizador de puntuación expone `delimiterAudit`: tipos de pares declarados por la política del idioma, pares coincidentes, aperturas sin cierre, cierres sin apertura y `balanced`. El runtime publica la capacidad `pairedDelimiterAudit: implemented-policy-declared-pairs` y una advertencia `unbalanced-punctuation-delimiters:<blockId>` por bloque cuando corresponde.
- La auditoría es conservadora: solo reconoce pares direccionales declarados por la política; no adivina comillas simétricas, no interpreta el diálogo ni implementa UAX #9. Los spans siguen siendo slices UTF-16 de la fuente y el documento no se modifica.
- Se añadió una regresión por cada uno de los 30 idiomas base para los casos equilibrado, apertura sin cierre y cierre sin apertura. También se cubren pares anidados/cruzados, signos invertidos españoles y apóstrofos franceses U+2019.
- Se corrigió el reconocimiento de letras Unicode en la regla que evita confundir apóstrofos con cierres de comillas. La muestra francesa `d’un` ahora se procesa sin un falso desequilibrio.
- **CI Área 1:** [workflow #47296960397](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47296960397), commit de los tests `7af285acb15534e2d9552bdf6c1cf30898089abe`: build/type-check PASS, suite **2.066/2.066 PASS**, auditoría de referencia-only **22/22 PASS**, benchmark, auditoría de los 30 paquetes y verificación de muestras originales terminados con éxito. Los pasos de corpus externo permanecieron omitidos.
- **Matriz Node.js 26:** Ubuntu y Windows PASS. macOS permanecía en cola al registrar este corte; no se declara todavía validación terminal de los tres hosts.
- **Alcance no cerrado:** el resultado acredita integridad estructural de delimitadores y ejecución técnica; no certifica puntuación gold, morfología, sintaxis, comprensión de citas ni aceptación integral RUNTIME-30. Los idiomas zh/ja/th/vi siguen pudiendo devolver `partial` sin léxico propio aprobado.

## Estado técnico y datos reales

- Unicode propio 18.0.0: normalización canónica, Full Case Folding y segmentación de grafemas UAX #29. El auditor de normalización confirma que producción no usa APIs de normalización del host.
- CI Área 1 [#47252750307](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47252750307): type-check/build, auditoría Unicode, verificación de tablas, muestras y paquetes; **2.211/2.211 pruebas PASS**, 0 fallos. El job principal terminó `success`.
- Node.js 26 en Windows y Ubuntu: success. macOS estaba en cola al registrar el corte; la matriz de tres hosts sigue pendiente para este commit.
- Adquisición UD live train-only: cinco fuentes / cinco perfiles para `zh-Hant`, `zh-Hans`, `ja-JP`, `vi-VN`, `th-TH`; esquema 1.1.0 con normalización propia Unicode 18.0.0. 19.346 oraciones, 388.068 tokens léxicos y 61.777 hashes únicos; 5/5 SHA-256 verificados, 0 discrepancias de reconstrucción y 2 guiones bajos japoneses literales desambiguados. Perfil y corpus permanecieron en runner temporal, no en PC/Git/artifacts. Detalle: [expediente UD](docs/UD_WORD_SEGMENTATION_PRIVATE_ACQUISITION.md).
- Tatoeba: adquisición histórica live de 115.414 registros en 30/30, pero almacenada temporalmente; Urdu 2.840 y Tamil 574. No se confunde con corpus persistente ni gold.
- Common Voice 27.0: importador con pruebas 55/55 en ejecución anterior; paquetes/TSV reales todavía no descargados/importados: contador real 0.
- Catálogo propio: 30 paquetes base, 97 variantes y 14 familias por variante. El último registro estructural indica 60/1.358 pares familia-variante declarados, 0 aprobados por revisores y 0 paquetes `READY_OFFLINE`.

## Límites lingüísticos que siguen abiertos

Las pruebas de ruta en 30 idiomas no demuestran revisión nativa ni comprensión completa. El locale continúa siendo explícito; no hay detección automática calibrada, morfología, sintaxis profunda, traducción/transliteración general ni reordenación visual bidi. Chino, japonés, tailandés y vietnamita pueden permanecer `partial` sin léxico aprobado para la variante. Los perfiles UD son hash-only y no están integrados automáticamente en `processLanguageDocument`. Aceptación gold integral registrada: **0/30 idiomas y 0/97 variantes**.

**Conclusión:** la adquisición/entrenamiento privado de cinco variantes UD y su normalización reproducible 1.1.0 están implementados y verificados en CI; la persistencia en el equipo del propietario y la aceptación lingüística de las 30 lenguas aún no están completas.
---

## Validación CI Área 1 — 2026-12-03

La validación posterior [Área 1 #47205257401](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47205257401), commit `a1a918b5b583396f7e18db50bd258a3069651b11`, confirmó type-check/build y **2.111/2.111 PASS**. Treinta casos recorren `processLanguageDocument` con léxico aprobado de prueba e `Intl.Segmenter` desactivado; incluye comprobación de inmutabilidad de las tablas. No acredita aceptación gold ni variantes regionales.

Workflow [#47204086348](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47204086348), revisión `990fc8f722459631a569df8959a294bb2896f930`: **type-check/build correctos; 2.108/2.108 pruebas PASS; benchmarks completados; auditoría de recursos propios y verificación de muestras originales ejecutadas**. La batería incorpora la conformidad de 1.606 mapeos completos Unicode C/F y dos overrides Turkic T, junto con regresiones de trie y documento mixto. La calidad lingüística gold y la revisión independiente de paquetes continúan siendo puertas separadas.

---

## LNG-004B 0.4.5 / RUNTIME-30 0.6.3 — Unicode Full Case Folding — 2026-12-03

- **Implementación:** `src/unicode-case-fold.ts` aplica el plegado completo Unicode 18.0.0, con los mapeos C/F y los overrides Turkic T. Las tablas `src/unicode-case-fold-data.ts` se generan desde el UCD `CaseFolding.txt` ya versionado dentro del proyecto.
- **Integración:** el trie de léxicos aprobados pliega el lema completo antes de segmentar claves; el texto fuente se procesa por grafema y cada expansión se mantiene agrupada. Solo se acepta un final de coincidencia al cierre de un grafema original, preservando escritura y offsets UTF-16.
- **Cobertura:** conformidad automatizada con 1.606 mapeos completos C/F y los dos overrides T; regresiones para Straße/STRASSE, ẞ, ligaduras, equivalencia NFC, sigma griega e I/ı e İ/i turcas; duplicados equivalentes se rechazan.
- **Reproducibilidad:** `npm run verify:unicode-case-fold` comprueba la generación exacta de tablas, build y tests focalizados. No agrega dependencias de ejecución ni código de terceros.
- **Alcance:** mejora la normalización de claves léxicas; no aumenta por sí sola la cantidad de entradas aprobadas ni convierte borradores pendientes de revisión nativa en léxico de producción. RUNTIME-30 continúa abierto hasta completar los criterios lingüísticos/gold y multiplataforma.

---

## LNG-004B 0.4.4 / RUNTIME-30 0.6.2 — normalización léxica por locale — 2026-12-03

- **Código:** src/language-segmenter.ts compara los lemas del trie aprobado con minúsculas locales; contempla turco y unifica sigma griega final. La clave de duplicados usa la misma comparación. El texto fuente, la grafía de salida y los offsets no cambian.
- **Sin ICU:** regresiones de léxico aprobado para zh/ja/th/vi sin Intl.Segmenter; los segmentos no cubiertos siguen explícitamente como other, sin límites inventados.
- **Documento mixto:** cinco bloques y variantes exactas en-US, zh-Hans, ja-JP, th-TH, vi-VN, sin ICU, cada uno con su propio léxico. También se comprobó el aislamiento de variantes y la reconstrucción UTF-16.
- **Pruebas de caja:** inglés, vietnamita, turco y griego; dos entradas de la misma variante que sólo difieren por caja se rechazan como duplicados.
- **Scorer:** un perfil sintético cubre los 30 idiomas del catálogo y devuelve estado técnico complete; conserva und, sin probabilidad, calibración o asignación.
- **Límite:** comparación por toLocaleLowerCase, no CaseFolding completo (por ejemplo, ß y ss no se equiparan necesariamente); el comportamiento puede depender de ICU/CLDR. No se certifica paridad Node/browser/Android WebView/Electron.
- **Área 1:** [workflow #47201617927](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47201617927), **2.097/2.097 PASS**, cero fallos.
- **Integración 1/2/3:** [workflow #47201618145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47201618145), Área 1 **2.097**, Área 2 **1.167**, Área 3 **2.453**, integración real **23**; **5.740/5.740 PASS**, cero fallos.
- **Datos:** no hubo descarga live ni nuevos corpus/modelos; no se altera el contador de adquisición real.

---

## LNG-003B 1.0.0 — puntuación opcional con perfiles privados de caracteres — 2026-12-03

- **Nueva API:** `scoreCharacterNgramProfileEvidence(input)`, exportada desde `src/index.ts`. Puntúa un bloque contra un artefacto privado `unicode-character-ngram-profile/1.0.0`, verifica el SHA-256 exacto, valida los 30 códigos posibles, los conteos por orden y la declaración de privacidad.
- **Resultado conservador:** produce log-verosimilitudes ortográficas, no probabilidades ni confianza. El idioma oficial permanece `und`; no se ejecutan detección, selección ni reasignación de locale. La API es opcional y no añade latencia a `processLanguageDocument` cuando no se invoca.
- **Privacidad:** no devuelve ni almacena el texto, el texto normalizado o los n-gramas literales. El artefacto debe permanecer privado y su digest debe proceder del recibo de entrenamiento.
- **Cobertura:** los perfiles que no contienen los 30 idiomas devuelven `partial`, aunque se puntúen todas sus ventanas. Para bloques grandes puede aplicarse muestreo uniforme determinista; la salida identifica siempre si fue parcial.
- **Multiplataforma:** se expone la versión Node/ICU/Unicode del perfil de entrenamiento y se advierte que `toLocaleLowerCase` depende del host; no se certifica paridad Node/browser/Android WebView/Electron.
- **Pruebas:** SHA-256, digest y contrato de privacidad, ranking estadístico controlado, muestreo, cobertura parcial y escrituras CJK/japonés/tailandés/tamil/urdu. Fixtures sintéticos; no son gold humano.
- **CI de Área 1:** [workflow #47200058154](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47200058154): type-check/build y suite **2.092/2.092 PASS**, auditoría de paquetes, muestras base y preflight: `success`.
- **Integración transversal:** [workflow #47200058169](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47200058169): builds de Áreas 1/2/3, auditoría QA 30 idiomas/97 variantes, Área 1 **2.092/2.092**, Área 2 **1.160/1.160**, Área 3 **2.436/2.436** e integración real **23/23**. Total **5.711/5.711 PASS**, cero fallos; workflow `success`.
- **Adquisición:** no se ejecutó descarga live Tatoeba/Common Voice ni entrenamiento nuevo. Los resultados no incrementan los contadores de corpus externo.

---

## RUNTIME-30 0.6.1 — presupuestos end-to-end armonizados a 1 MiB — 2026-12-03

- **Capacidad por bloque:** el runtime conserva 256 KiB como valor predeterminado y admite una configuración máxima de 1 MiB por bloque. Perfil Unicode, recopilación de evidencia lingüística y análisis de puntuación comparten ese mismo máximo; antes esas tres operaciones se detenían en 256 KiB aunque el runtime permitía configurar más.
- **Aislamiento de importadores:** los adaptadores canónicos de texto y PDF mantienen un límite de 256 KiB por bloque/página, ahora declarado de forma independiente del máximo del perfil Unicode. No se amplían los lotes de importación de forma accidental.
- **Regresión end-to-end:** un bloque de 256 KiB + 1 UTF-16 (un único grafema combinado) atraviesa la API pública; perfil Unicode, evidencia, puntuación y grafema/palabra/oración completan sin huecos y reconstruyen la fuente exacta.
- **CI de Área 1:** [workflow #47197237256](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47197237256): type-check/build, suite **2.080/2.080 PASS**, auditoría de paquetes y muestras originales aprobadas; `success`.
- **Integración transversal:** [workflow #47197237203](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47197237203), del mismo cambio: builds de Áreas 1/2/3, auditoría del corpus de QA 30/97, suites de Área 1 **2.080/2.080**, Área 2 **1.160/1.160**, Área 3 **2.434/2.434** e integración real **23/23**. Total **5.697/5.697 PASS**, cero fallos; workflow `success`.
- **Adquisición:** los pasos live de Tatoeba/Common Voice y top-ups se omitieron; esta tanda no aumenta corpus ni afirma entrenamiento nuevo.

---

## RUNTIME-30 0.6.0 — idiomas explícitos por bloque y léxicos aislados por variante — 2026-12-03

- **API pública:** `processLanguageDocument` admite `blockLanguageOverrides`, con índices base cero sobre bloques terminales de texto en orden de lectura. Los bloques sin override heredan el locale predeterminado; índices repetidos/inexistentes y tags no admitidos se rechazan. No hay detección automática ni reasignación inferida.
- **Procesamiento por locale:** cada bloque usa su perfil de escritura/dirección y su política de puntuación. La segmentación de palabra/oración recibe spans de locale completos por bloque; los offsets UTF-16 absolutos y la reconstrucción literal se conservan.
- **Léxicos mixtos:** las entradas aprobadas se validan contra los locales exactos que aparecen declarados en bloques (incluido el locale predeterminado). El motor agrupa por variante y no aplica entradas de una variante a otro bloque. Regresión integrada con `en-US` y `zh-Hans`.
- **Cobertura en un documento:** una prueba procesa los 30 idiomas base en 30 bloques, verifica perfiles de escritura/puntuación y las tres granularidades (grafema, palabra, oración), sin huecos ni bloques omitidos.
- **Contratos públicos:** los tipos `LanguageDocumentRuntimeBlockLanguageOverride` y `LanguageDocumentRuntimeBlockLanguageDeclaration` están exportados desde `src/index.ts`. La guía `docs/LANGUAGE_DOCUMENT_RUNTIME.md` documenta índices, herencia, respuesta y aislamiento por variante.
- **CI de Área 1:** [workflow #47195986696](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47195986696), ejecución del 3 de diciembre de 2026: type-check/build, suite **2.079/2.079 PASS**, auditoría de los 30 paquetes propios, verificación de muestras base y preflight: `success`.
- **Adquisición:** los pasos live de Tatoeba/Common Voice y preparación de datos quedaron `skipped` en esa ejecución; no se contabiliza descarga, ampliación de corpus ni entrenamiento nuevo.
- **CI transversal:** [workflow #47195986440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47195986440), commit `ffee1b64eb3a9cd13c8f1c96d2d3a812a48cb69e`: builds de Áreas 1/2/3, auditoría de paquetes, verificación de muestras, ingestión local existente en Área 2, QA sintético 30 idiomas/97 variantes y suites de las tres áreas: Área 1 **2.079/2.079**, Área 2 **1.160/1.160**, Área 3 **2.434/2.434**, integración real **23/23**. Total **5.696/5.696 PASS**, cero fallos; workflow `success`.
- **Puerta de aceptación:** el resultado anterior demuestra contratos y comportamiento técnico con fixtures. Se mantiene **0/30 idiomas y 0/97 variantes con aceptación lingüística integral** hasta contar con revisión nativa independiente y corpus gold; siguen pendientes detección automática calibrada, morfología/sintaxis profundas, UBA visual completa y paridad integral Node/browser/Android WebView/Electron/Windows/macOS.

---

## LNG-004A 0.4.3 / RUNTIME-30 0.5.0 — fallback CJK/Thai sin ICU y cierre técnico transversal — 2026-12-03

- **Fallback léxico seguro:** si zh/ja/th no dispone de `Intl.Segmenter` y la entrada no incluye un léxico propio aprobado para la variante exacta, el segmentador usa el motor propio para conservar cada corrida no clasificada como `other`, mantiene puntuación/espacios y offsets UTF-16 y devuelve `partial`. No divide arbitrariamente por carácter ni inventa palabras. `processLanguageDocument` mantiene el documento disponible: grafemas y oraciones siguen con sus motores propios, texto reconstruido exactamente y estado global parcial.
- **No degradar sin necesidad:** si en ese mismo escenario solo hay puntuación o números reconocidos (incluidas cifras tailandesas), no existen corridas léxicas desconocidas y el resultado puede permanecer `complete`; la advertencia de ausencia ICU se emite solo cuando hay texto léxico sin clasificar.
- **Versiones:** `LANGUAGE_SEGMENTATION_ENGINE_VERSION = 0.4.3`; `LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION = 0.5.0`. Pruebas directas de `segmentLanguageText` y de la API `processLanguageDocument`, incluyendo ejecución sin ICU para zh/ja/th, reconstrucción exacta, no falsos tokens y offsets absolutos.
- **CI de Área 1:** [workflow #47192672607](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47192672607), commit `1bffd54f33cd3ba24016c65575671fc151c9d3b8`: compilación y tipos aprobados; suite **2.075/2.075 PASS**, cero fallos; auditoría de paquetes y muestras base aprobadas.
- **CI transversal:** [workflow #47192672503](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47192672503), mismo commit: builds de Áreas 1/2/3 y QA de **30 idiomas/97 variantes**; Área 1 **2.075/2.075**, Área 2 **1.160/1.160**, Área 3 **2.425/2.425**, integración real **23/23**. Total **5.683/5.683 PASS**, cero fallos; workflow `success`.
- **Inventario CJK/Thai pendiente:** el barrido de recursos propios encontró 80 entradas candidatas por idioma en zh, ja y th (core, expanded y draft); las 80 de cada uno siguen `pending-native-speaker-review`. No se promueven a motor productivo ni se consideran datos gold.

**Límites de aceptación:** esta validación cierra contratos, integridad y ejecución técnica de los fallbacks; no declara RUNTIME-30 terminado ni eleva aceptación lingüística. Las entradas CJK/Thai requieren revisión humana nativa y evidencia propia antes de habilitarse. Siguen pendientes aceptación gold por idioma/variante, morfología, sintaxis, detección automática calibrada, segmentación semántica de cláusulas/diálogo, UBA visual completa y paridad Node/browser/Android WebView/Electron/Windows/macOS.

## ING-015 / RUNTIME-30 — normalización reversible 0.2.0 y pipeline ICU-free — 2026-12-03

Se cerraron tres frentes ejecutables de la ruta Unicode/documento, sin modificar las carpetas de las otras áreas:

- **Procedencia de mapas:** las consultas de offsets ya no confían en que una proyección y sus arrays estén simplemente congelados. Solo admiten objetos creados por el normalizador o restaurados después de validar el snapshot, identidad, revisión, contenido y límites. Una regresión construye deliberadamente un mapa congelado falsificado con offsets duplicados y comprueba que ambas direcciones lo rechazan. Código: `d06ccbb77c671d41f895bea07d25d0a534e6adee`.
- **Normalización propia:** la proyección reversible NFC/NFD pasó de `Intl.Segmenter` a `segmentExtendedGraphemes`, motor del proyecto con UAX #29 / Unicode 18.0.0. La restauración de mapas 0.1.0 solo se admite tras recalcular y comparar cada límite contra el snapshot; el resultado restaurado se eleva a 0.2.0. Ya no se consulta ICU/CLDR para límites de grafema. `String.prototype.normalize` sigue dependiendo de los datos Unicode del runtime JavaScript; esa limitación se declara. Código: `90c2ca5cc1324a8b6ae9ee2290a1dfb925639d46`.
- **Cobertura end-to-end:** con `Intl.Segmenter` desactivado, pruebas de normalización NFC para 30 muestras base conservan inicio/fin y mapa de rango UTF-16; `processLanguageDocument` recorre las 30 bases usando fixtures léxicos contractuales propios, y recorre las 27 bases con escritura ortográfica separada por espacios sin añadir léxico. Los fixtures de léxico son sintéticos y prueban el cableado de API; no constituyen aprobación de hablantes nativos ni datos gold. Pruebas: `1b1eacfea1e745c05d5b129c2b7b0159c1cbf416`, `5e57a39658f2772c8ae77f783fbb62e9dd9175a2` y `2f954fed7263f1b1e10a8ea66265457f67ab0b81`.
- **CI terminal de Área 1:** workflow [#47190621622](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47190621622), commit `2f954fed7263f1b1e10a8ea66265457f67ab0b81`: type-check/build **success**; suite **2.072/2.072 PASS, 0 fallos**; auditoría de los 30 paquetes propios, muestras originales y preflight Tatoeba **success**.
- **Integración transversal:** workflow [#47190621635](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47190621635), mismo commit: builds de áreas 1/2/3, auditorías, suites de Área 1 **2.072/2.072** y Área 2 **1.160/1.160**, e integración real **23/23**: success. La suite unitaria de Área 3 quedó en **2.397/2.398** por un único fallo en `3/tests/literary-handler-adapters.test.mjs`, prueba de continuidad de objetos narrativos; esa carpeta pertenece a otro frente y no se modificó aquí. Por tanto, el workflow transversal completo queda en failure pese a las pruebas de integración real aprobadas.

**Límites que se mantienen:** esto cierra validaciones técnicas de offsets, grafemas y recorrido de API; no declara RUNTIME-30 completo. La segmentación de palabras de chino, japonés y tailandés requiere ICU del anfitrión o inventarios propios con revisión lingüística real; los fixtures sintéticos no habilitan producción. Siguen sin certificación gold las variantes regionales, la morfología/sintaxis, la detección automática y la paridad Node/browser/Android WebView/Electron. No incrementar aceptación humana de idioma por el 30/30 de pruebas técnicas. Detalle de la proyección: [REVERSIBLE_UNICODE_NORMALIZATION.md](docs/REVERSIBLE_UNICODE_NORMALIZATION.md).

## LNG-004A 0.3.9 — errores del host de segmentación delimitados — 2026-12-03

El fallback de palabras zh/ja/th ahora convierte fallos de `Intl.Segmenter.supportedLocalesOf()` y `resolvedOptions()` en resultados estructurados `unavailable`. También rechaza respuestas inválidas del host (lista de locales no-array o locale resuelto vacío), sin permitir que esas excepciones interrumpan `segmentLanguageText`.

Regresiones añadidas para las cuatro rutas de error. La iteración del segmenter ya estaba protegida y mantiene su código de error específico. Commit de código: `8359e1fba0bc869f06046323455c63b6d47c8d09`. **CI terminal aprobada:** Área 1 **2.047/2.047** (workflow [#47175937314](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47175937314)); integración transversal Área 1 **2.047/2.047**, Área 2 **1.146/1.146**, Área 3 **2.303/2.303** y contratos **23/23** (workflow [#47175937443](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47175937443)). El cambio no sustituye ICU/CLDR, no introduce tokens léxicos inventados y no cierra RUNTIME-30.

# Estado de Fase 1 — runtime de los 30 idiomas

## Grafemas propios UAX #29 — LNG-004C 0.1.1 / runtime 0.4.5 — 2026-12-03

Se reemplazó la auditoría de grafemas dependiente de `Intl.Segmenter` por un motor propio con tablas UCD Unicode 18.0.0. El cambio afecta el auditor de fronteras, la granularidad pública `grapheme` y la capacidad declarada por `processLanguageDocument`.

- Datos fijados: 1.392 rangos Grapheme_Cluster_Break, 483 rangos Indic_Conjunct_Break y 156 rangos Extended_Pictographic.
- Cobertura del algoritmo: CRLF, controles, Hangul, Extend/ZWJ/SpacingMark, Prepend, GB9c índico conforme a UAX #29 revisión 49 (Linker + Extend* antes de Consonant), secuencias emoji ZWJ, parejas de indicadores regionales y GB999.
- Prueba con los **853/853 casos oficiales** de `GraphemeBreakTest.txt` Unicode 18.0.0 y prueba de regeneración determinista de tablas.
- Pruebas de auditor, segmentador público y API `processLanguageDocument` con `Intl.Segmenter` deshabilitado; reconstrucción exacta y offsets UTF-16.
- Versiones: segmentador **0.3.8**, auditor **0.2.0**, runtime **0.4.5**.

**CI terminal aprobada en el commit `f469c68fa07009270f022d58ac2967ef89b4b08d`:** Área 1 [workflow #47173153119](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47173153119): type-check/build, **2.044/2.044 pruebas PASS**, benchmarks y auditoría del paquete lingüístico: success. Integración transversal [workflow #47173153195](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47173153195): builds de áreas 1/2/3, auditoría de paquetes base, verificación de 30 muestras originales y QA de 97 variantes; Área 1 **2.044/2.044**, Área 2 **1.146/1.146**, Área 3 **2.303/2.303**, integración real **23/23**: success.

Benchmarks CI (runner alojado, no promesa de rendimiento en cada dispositivo): lector ASCII 16 MiB **18,89 MiB/s**, ASCII 64 MiB **20,60 MiB/s**, UTF-8 mixto 16 MiB **78,21 MiB/s**, consumidor lento 1 MiB **11,77 MiB/s**; máximo observado de chunks de entrada pendientes: **1**. Agregación hash/n-gram sintética, 3.600 registros/30 idiomas: reducción de operaciones hash **97,42%** y speedup medido **7,19×**, con frecuencias y hashes idénticos.

La validación CI confirma conformidad UAX #29 automatizada y comportamiento técnico del runtime; no certifica morfología/sintaxis, variantes regionales gold ni aceptación humana. El cambio no elimina ICU/CLDR de la segmentación de palabras en chino, japonés y tailandés; RUNTIME-30 sigue abierto para esas puertas. Véase [LNG-004C](docs/UNICODE_GRAPHEME_UAX29.md). El cambio no elimina ICU/CLDR de la segmentación de palabras en chino, japonés y tailandés; tampoco certifica morfología/sintaxis ni aceptación gold de los 30 idiomas. Véase [LNG-004C](docs/UNICODE_GRAPHEME_UAX29.md).

## Restricción por inventario para geresh/gershayim — LNG-004A 0.3.7 — 2026-12-03

Se cerró el falso positivo potencial de la regla hebrea: el tokenizador solo une U+05F3/U+05F4 cuando la secuencia actual coincide con una abreviatura declarada del inventario. Las formas `ד״ר` y `גב׳` siguen siendo tokens completos; una secuencia no declarada como `שלום׳` deja el geresh como puntuación separada. La prueba cubre palabra, puntuación, API pública, reconstrucción y spans UTF-16.

Versiones: segmentación **0.3.7**, puntuación **0.2.4**, runtime **0.4.4**.

**Validación sobre el commit `3cf4390fe76ac0f9a4462f7337e6605f5ae23cae`:**
- Área 1 [workflow #47168404760](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47168404760): type-check/build, **2.039/2.039 pruebas PASS**, benchmarks y auditorías: success.
- Integración cruzada [workflow #47168404759](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47168404759): Área 1 **2.039/2.039**, Área 2 **1.143/1.143**, Área 3 **2.303/2.303**, integración real **23/23**; success.

Esta restricción reduce falsos positivos, pero no convierte el inventario en una gramática hebrea completa ni en una norma gold. La revisión nativa/regional sigue pendiente; no aumenta el contador de aceptación integral RUNTIME-30.

## Abreviaturas hebreas: geresh/gershayim en tokenización y puntuación — 2026-12-03

Se cerró una subcapacidad en tres capas del runtime:
- **Palabras:** el tokenizador conserva U+05F4 (`״`) entre letras y U+05F3/U+05F4 como marca final de formas abreviadas conocidas, sin separar `ד״ר` y `גב׳`.
- **Puntuación:** la política reconoce las marcas internas de las abreviaturas hebreas declaradas y las clasifica como `pause-or-abbreviation`; no las eleva a fronteras de oración. Las comas posteriores siguen siendo `clause-separator`.
- **API pública:** `processLanguageDocument` verifica la operación completa con prefijo emoji, dos abreviaturas, reconstrucción literal, spans UTF-16 y dos oraciones reales.

Versiones: segmentación **0.3.6**, puntuación **0.2.4**, runtime **0.4.4**. El análisis prefiltra los signos con un inventario precomputado por idioma para evitar búsquedas de abreviaturas en puntuación no declarada.

**Validación sobre el commit `940d90196f31508beb96e5d1c5a58fbb703ae24a`:**
- Área 1 [workflow #47167599221](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47167599221): type-check/build, **2.037/2.037 pruebas PASS**, benchmarks y auditorías: success.
- Integración cruzada [workflow #47167599466](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47167599466): Área 1 **2.037/2.037**, Área 2 **1.143/1.143**, Área 3 **2.303/2.303**, integración real **23/23**: success.

El contador de aceptación integral RUNTIME-30 no aumenta por esta subcapacidad. Las formas siguen siendo candidatos del proyecto pendientes de adjudicación lingüística competente; no constituyen cobertura morfológica completa ni reglas certificadas de todas las variantes.

## Abreviaturas con equivalencia Unicode canónica — 2026-12-03

Se corrigió un falso límite de oración cuando una abreviatura declarada aparece en forma Unicode descompuesta. Por ejemplo, la entrada española `núm` ahora también se reconoce en el manuscrito como `nu\u0301m`, sin cambiar ni normalizar el texto original.

- `LANGUAGE_PUNCTUATION_POLICY_VERSION`: **0.2.3**.
- La comparación exacta existente sigue siendo la ruta rápida.
- La recuperación NFC se activa solo si la ventana cercana al signo contiene una marca Unicode (`\p{Mark}`); explora límites de puntos de código con una ventana máxima de 64 unidades UTF-16 hacia cada lado.
- Los spans de puntuación, offsets y segmentos siguen apuntando al contenido original. No se reescribe ni normaliza el manuscrito.
- Se añadieron regresiones directas en `tests/language-punctuation-policy.test.mjs` y una prueba de extremo a extremo con `processLanguageDocument` en `tests/runtime-abbreviation-regressions.test.mjs`. La prueba pública antepone un emoji para comprobar offsets absolutos, verifica que `nu\u0301m. 12` permanece en la misma oración y exige reconstrucción exacta.

**Validación final sobre el commit `10a4e07b5218f89b7de31d5bc60c68d321d2f7c9`:**
- Área 1 [workflow #47165607279](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47165607279): type-check/build, suite completa, benchmarks, auditoría de los paquetes propios y verificación de muestras: **success**.
- Integración cruzada [workflow #47165607387](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47165607387): builds independientes de las tres áreas, suites de Área 1/2/3, auditorías y pruebas reales de integración: **success**, 19/19 pasos completados.

**Límite:** la mejora cubre equivalencias canónicas de abreviaturas que ya están en la lista del idioma; no detecta abreviaturas desconocidas ni certifica reglas regionales. La revisión lingüística competente y la aceptación integral RUNTIME-30 siguen pendientes.

**Corte:** 2026-12-03. **Rama:** `main`. **Estado global:** en progreso; RUNTIME-30 no se declara cerrado.

## Conectores ortográficos en el recorrido público — 2026-12-03

Se incorporó `tests/runtime-word-connectors.test.mjs`: ejecuta `processLanguageDocument` con ejemplos ingleses, franceses y persas para verificar que los conectores internos declarados por el segmentador conservan candidatos completos (`author's`, `well-known`, `L’homme`, `porte-monnaie`, `کتاب‌ها`, `می‌خوانم`). Se comprueban locale exacto, reconstrucción y todos los spans UTF-16 sobre la fuente, con un prefijo emoji para detectar desplazamientos absolutos.

**CI:** Área 1 [#47160721685](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47160721685), **1.965/1.965 PASS**. Integración [#47160721620](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47160721620), Área 1 **1.965/1.965**, Área 2 **1.142/1.142**, Área 3 **2.303/2.303**, integración **23/23**; total **5.433/5.433 PASS**, cero fallos.

Los conectores se validan como comportamiento del tokenizador ortográfico candidato en estos casos; no se certifica su validez gramatical universal ni se afirma análisis morfológico. Revisión lingüística por hablantes competentes sigue pendiente.

## Integridad del estado ante indicios lingüísticos incompletos — 2026-12-03

Se corrigió un falso `complete` en la API pública: si cualquier bloque agota el presupuesto de tokens de indicios lingüísticos, omite evidencia o no puede completar esa fase, el estado del documento ahora es `partial`. También se emite una advertencia explícita si la selección provisional falla. Las segmentaciones y la lectura pueden seguir completas; el estado global ya no oculta que una fase auxiliar quedó incompleta. La lengua oficial sigue en `und` dentro del subsistema de indicios y la selección se abstiene con `partial-evidence`.

**Regresión reproducible:** `tests/runtime-evidence-budget.test.mjs` procesa 16.400 tokens, supera el límite predeterminado de 16.384 indicios y comprueba simultáneamente: reconstrucción exacta, grafemas/palabras/oraciones completas, puntuación completa, evidencia parcial, abstención y estado global `partial`.

**Validación CI:** Área 1 [workflow #47159712288](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47159712288): type-check/build y **1.962/1.962 pruebas**, 0 fallos. Integración cruzada [workflow #47159712281](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47159712281): Área 1 **1.962/1.962**, Área 2 **1.142/1.142**, Área 3 **2.303/2.303**, contratos **23/23**, total **5.430/5.430**, resultado `success`.

Commits de la corrección: runtime [`927bb48`](https://github.com/jmpixelapp-jpg/desarrollo/commit/927bb481e26560edc43ea9b933775a53a2143f6d), regresión [`f64ad9f`](https://github.com/jmpixelapp-jpg/desarrollo/commit/f64ad9f91ba53b25b441fc0be633ba3041d31f4c), contrato técnico [`49e6824`](https://github.com/jmpixelapp-jpg/desarrollo/commit/49e6824225320d85cbc3d71c53bba66b420883c2).

## RUNTIME-97 por API pública y procedencia del perfil — 2026-12-03

Se amplió la prueba regional para ejecutar la API pública `processLanguageDocument(input)`, no solo el segmentador aislado. `tests/runtime-97-public-api-integration.test.mjs` procesa **194 documentos**: una muestra de palabra y una de oración para cada uno de los **97 tags BCP 47 catalogados**. Comprueba locale solicitado/canónico exacto, ausencia de fallback, reconstrucción íntegra, cobertura estructural y spans UTF-16 contiguos ligados al texto fuente. También verifica el rechazo temprano de cuatro tags no admitidos, sin sustituirlos por el idioma base.

La respuesta pública incorpora `language.runtimeProfile` con `profileId`, `schemaVersion` y `policyInheritance`. Los tags base informan `base-language-exact`; las variantes informan `inherited-from-base-language`. Por ejemplo, `pt-BR` conserva el tag regional, pero declara que todavía aplica el perfil base `pt`; no se simula que existan reglas regionales especializadas.

**Validación CI:** Área 1 [workflow #47157965508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47157965508) terminó `success`: type-check/build y **1.961/1.961 pruebas**, 0 fallos. La integración completa [workflow #47157965480](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47157965480) terminó `success`: Área 1 **1.961/1.961**, Área 2 **1.142/1.142**, Área 3 **2.303/2.303** e integración real **23/23**; total **5.429/5.429**, sin fallos.

Commits de esta mejora en `main`: runtime y metadatos de perfil [`ad1a1c9`](https://github.com/jmpixelapp-jpg/desarrollo/commit/ad1a1c997b3782664d1cce3c9949fb2e7199e109), prueba corregida [`53896ec`](https://github.com/jmpixelapp-jpg/desarrollo/commit/53896ec591b1192a51996bb3428edc611d39d79a), y guía técnica [`8c60fe8`](https://github.com/jmpixelapp-jpg/desarrollo/commit/8c60fe80c9075da7cc319ee489ca10e391f26b5c).

**Límite que permanece:** las muestras regionales son borradores originales sintéticos, no corpus empírico ni gold, y están pendientes de revisión humana. Esta CI acredita el recorrido técnico y los contratos de integración, no precisión lingüística ni aceptación integral de los 30 idiomas/97 variantes. `RUNTIME-30` sigue en progreso; las variantes todavía heredan políticas del idioma base.

## Resultado nuevo verificado

La suite pública `tests/runtime-30-integration.test.mjs` cubre **dos muestras originales de QA por cada uno de los 30 idiomas base**: una frase ordinaria y una frase/caso Unicode más exigente. Cada una recorre `segmentTextDocument` → `buildCanonicalTextDocumentModel` → perfil Unicode de escritura/dirección → `segmentCanonicalDocumentLanguage` en grafema, palabra y oración.

- Muestras: **60/60** (30 ordinarias + 30 complejas).
- Recorridos de segmentación: **180** (60 muestras × 3 granularidades).
- Por muestra: reconstrucción exacta, cobertura completa, spans contiguos UTF-16, correspondencia `text.slice()`, locale exacto en word/sentence y ausencia de texto omitido.
- Casos complejos: signos y diacríticos, marcas combinantes, vocalización árabe/hebreo, jamo coreano, mezcla Han/Hiragana/Katakana, escrituras índicas, ZWNJ persa, tonos vietnamitas y escritura tailandesa sin espacios.
- La muestra japonesa mixta Han/Hiragana/Katakana devuelve `partially-determined` en el perfil direccional; se conserva esa abstención del runtime en lugar de imponer LTR.

**Validación final:** commit [`f090ab1db59556424e55fa9f650c54fcc8a658ce`](https://github.com/jmpixelapp-jpg/desarrollo/commit/f090ab1db59556424e55fa9f650c54fcc8a658ce); GitHub Actions [Cross-area contract integration #4306](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564), resultado general `success`. Typecheck/build de las tres áreas: `success`. Suites: Área 1 **1112/1112**, Área 2 **932/932**, Área 3 **1372/1372**; integración real 1→2→3 **22/22**. Auditoría de paquetes, verificación de muestras e ingestión de recursos locales: `success`.

El resultado prueba el recorrido técnico en Node.js 22 CI, no aceptación lingüística completa.

## Resultado adicional verificado — corte 2026-12-03

El test `runtime-30-integration.test.mjs` cubre los **97 tags BCP 47 catalogados**. Primero ejecuta una muestra sintética del idioma base con cada locale exacto. Además, ahora carga y procesa las muestras originales propias de los dos registros de borradores regionales:
- `word-segmentation-97-v0.1.0/samples.jsonl`: **194 muestras de palabra** (dos por tag).
- `sentence-segmentation-97-v0.1.0/samples.jsonl`: **194 muestras de oración** (dos por tag).
- Total: **388 textos de borrador**, cuatro por cada uno de los 97 tags y dos granularidades por cada muestra.

Para cada entrada, el runtime procesa tanto palabra como oración, exige locale solicitado/resuelto exacto (sin fallback), reconstrucción literal, cobertura completa, spans UTF-16 contiguos y cero bloques omitidos. El test conserva los metadatos de origen y exige `goldStatus: not-gold`, `empiricalCorpusStatus: not-empirical-corpus` y `packageIntegration: false`.

- Tags catalogados procesados técnicamente: **97/97**.
- Muestras propias regionales ejecutadas: **388/388**.
- Granularidades procesadas por muestra: palabra y oración.
- Esto demuestra que el runtime consume esas entradas originales bajo su tag regional exacto; **no** demuestra la naturalidad, frecuencia o corrección lingüística regional. Los borradores siguen pendientes de revisión humana y no son corpus gold.
- Commit de código [93bc1935e8021fe1855c1a59beecb517d4f535fa](https://github.com/jmpixelapp-jpg/desarrollo/commit/93bc1935e8021fe1855c1a59beecb517d4f535fa) y corrección de esquema [769e90a62ed083a78caf383a63fff256ba275491](https://github.com/jmpixelapp-jpg/desarrollo/commit/769e90a62ed083a78caf383a63fff256ba275491). Área 1: [47156026447](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47156026447), type-check/build y **1.959/1.959 pruebas**, 0 fallos. La integración cruzada: [47156026416](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47156026416), **5.427/5.427 pruebas**, 0 fallos (Área 1: 1.959; Área 2: 1.142; Área 3: 2.303; integración: 23).

**Contadores:** smoke test técnico de idiomas base 30/30, tags BCP 47 97/97 y ejecución de borradores regionales 388/388; aceptación integral RUNTIME-30 sigue pendiente (0/30) y aceptación regional completa sigue pendiente (0/97).

## Matriz individual de ejecución técnica

| # | Código | Idioma | Escritura comprobada | Dirección | Resultado CI |
|---:|---|---|---|---|---|
| 1 | `en` | Inglés | Latn | LTR | PASS (2 muestras técnicas) |
| 2 | `zh` | Chino mandarín | Hani | LTR | PASS (muestra técnica) |
| 3 | `es` | Español | Latn | LTR | PASS (muestra técnica) |
| 4 | `fr` | Francés | Latn | LTR | PASS (muestra técnica) |
| 5 | `de` | Alemán | Latn | LTR | PASS (muestra técnica) |
| 6 | `ru` | Ruso | Cyrl | LTR | PASS (muestra técnica) |
| 7 | `ja` | Japonés | Hani + Hira | LTR | PASS (muestra técnica) |
| 8 | `pt` | Portugués | Latn | LTR | PASS (muestra técnica) |
| 9 | `it` | Italiano | Latn | LTR | PASS (muestra técnica) |
| 10 | `ar` | Árabe | Arab | RTL | PASS (muestra técnica) |
| 11 | `ko` | Coreano | Hang | LTR | PASS (muestra técnica) |
| 12 | `nl` | Neerlandés | Latn | LTR | PASS (muestra técnica) |
| 13 | `hi` | Hindi | Deva | LTR | PASS (muestra técnica) |
| 14 | `bn` | Bengalí | Beng | LTR | PASS (muestra técnica) |
| 15 | `ur` | Urdu | Arab | RTL | PASS (muestra técnica) |
| 16 | `tr` | Turco | Latn | LTR | PASS (muestra técnica) |
| 17 | `pl` | Polaco | Latn | LTR | PASS (muestra técnica) |
| 18 | `sv` | Sueco | Latn | LTR | PASS (muestra técnica) |
| 19 | `fa` | Persa | Arab | RTL | PASS (muestra técnica) |
| 20 | `id` | Indonesio | Latn | LTR | PASS (muestra técnica) |
| 21 | `vi` | Vietnamita | Latn | LTR | PASS (muestra técnica) |
| 22 | `el` | Griego | Grek | LTR | PASS (muestra técnica) |
| 23 | `he` | Hebreo | Hebr | RTL | PASS (muestra técnica) |
| 24 | `uk` | Ucraniano | Cyrl | LTR | PASS (muestra técnica) |
| 25 | `ro` | Rumano | Latn | LTR | PASS (muestra técnica) |
| 26 | `cs` | Checo | Latn | LTR | PASS (muestra técnica) |
| 27 | `th` | Tailandés | Thai | LTR | PASS (muestra técnica) |
| 28 | `da` | Danés | Latn | LTR | PASS (muestra técnica) |
| 29 | `no` | Noruego | Latn | LTR | PASS (muestra técnica) |
| 30 | `ta` | Tamil | Taml | LTR | PASS (muestra técnica) |

**Alcance del resultado:** PASS significa que las dos muestras sintéticas originales de ese idioma recorrieron correctamente el pipeline técnico probado. No significa precisión lingüística certificada, corpus empírico, gold humano, comprensión, traducción ni cobertura de todas las variantes. En japonés, el perfil de la muestra mixta no fuerza la dirección: informa `partially-determined`.

## Contadores que deben mantenerse separados

- Catálogo base declarado: **30/30**.
- Idiomas base con dos cohortes de smoke test técnico: **30/30**.
- Muestras sintéticas ejecutadas: **60/60**.
- Recorridos de segmentación: **180/180** (grafema, palabra y oración para cada muestra).
- Aceptación integral RUNTIME-30: **pendiente; no sumar 30/30 aceptados**.
- Variantes regionales probadas individualmente por esta suite: **0/97**.
- Detección automática de idioma: **no implementada por estas pruebas**; el perfil de escritura conserva `language.tag = und`.
- Corpus gold y evaluación humana por idioma: **no aportados por estas muestras**.
- CI #4306: Área 1 1112/1112; Área 2 932/932; Área 3 1372/1372; integración cruzada 22/22; workflow `success`.


## Límites actuales

1. Las 60 muestras se redactaron específicamente para pruebas de Motor Literario; son fixtures sintéticos originales, no documentos humanos ni corpus representativo.
2. La segmentación de palabra/oración usa `Intl.Segmenter` del runtime anfitrión y depende de ICU/CLDR. Este CI prueba el entorno Node 22; no certifica igualdad de resultados en Android WebView, Electron, Windows o macOS.
3. El perfil de escritura reconoce scripts, pero no identifica idioma: árabe, urdu y persa siguen separados por locale declarado, no por detección. Para texto mixto japonés puede devolver `partially-determined`; no se debe forzar dirección.
4. No se cierra aquí morfología, sintaxis, cláusulas, diálogo, transliteración, OCR, bidi visual completo, dialectos ni variantes.
5. Los tests sintéticos no permiten medir precisión/recall, falsos positivos/negativos ni calidad lingüística humana.
6. Los 97 tags regionales no están probados individualmente por este recorrido.

## Próximo trabajo de RUNTIME-30

1. Ampliar muestras negativas, ambiguas, mixtas, largas y adversas por idioma; la primera tanda de dos muestras por idioma ya está verde en CI.
2. Probar cada variante aceptada por el catálogo, separando idioma base y tag regional.
3. Profundizar en controles bidi, límites de párrafo/frase, regionalización de puntuación, texto mixto y secuencias Unicode más largas; los primeros casos de combinantes, vocalización, jamo, japonés mixto y Thai ya pasan.
4. Revisar si el runtime debe sustituir la dependencia de ICU/CLDR por algoritmos propios; no añadir paquetes funcionales de terceros.
5. Integrar resultados de cada operación en la matriz sin convertir una prueba de humo en aprobación de calidad.
6. Mantener separados RUNTIME-30, DATA-30 y COMPRENSIÓN-30.

No aumentar el contador de aceptación integral hasta tener código, tests específicos, integración y evidencia de límites para todos los criterios del documento de responsabilidad. El estado 30/30 aquí se refiere solo a recorrido técnico con dos fixtures por idioma.

## Nota de validación posterior — CI #4319 (snapshot documental)

El snapshot documental `20a13fbb23501a224e161330a32f867a14fd1dac` activó [Cross-area contract integration #4319](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46774137211), que concluyó `failure` por un error de sintaxis externo a Carpeta 1: `3/tests/character-motivation-goal-alignment-audit.test.mjs:73`, `SyntaxError: missing ) after argument list`. En ese workflow, Área 1 volvió a pasar **1112/1112**, Área 2 **932/932** y la integración cruzada **22/22**; Área 3 registró **1375/1376** y un fallo de carga del módulo. No se modificó ninguna ruta fuera de `1/` para corregirlo.

La validación integral verde del commit de código [`f090ab1db59556424e55fa9f650c54fcc8a658ce`](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564) sigue siendo evidencia válida para el runtime y las pruebas de Área 1 (workflow #4306 `success`). La CI posterior #4319 no debe presentarse como verde ni atribuirse al cambio de Carpeta 1. El estado global de `main` queda pendiente de que Área 3 repare y vuelva a validar ese test.

## Subcapacidad nueva — LNG-003A.1: evidencia interna zh/ja/th/ta (2026-12-02)

Se amplió el recolector de evidencia candidata:
- `zh`, `ja`, `th`: marcadores por subcadena en tramos continuos sin delimitación fiable por espacios.
- `ta`: marcadores internos que también pueden aparecer dentro de formas morfológicas aglutinadas; no se describe el tamil como escritura sin espacios.
- Cada span conserva `matchKind`, fragmento literal y offset UTF-16 absoluto; la comparación temporal NFC no altera el manuscrito.
- LNG-003E expone `substringMarkerOccurrences` por oración y en cobertura agregada.
- La etiqueta final permanece `und`; no se produce detector, confianza ni límite de palabra.

**Validación CI #4348:** [workflow completo success](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46775863308), commit de pruebas `388f7c5d120e073baeeb8ed561038295bbf8c325`. Área 1 **1114/1114**, Área 2 **932/932**, Área 3 **1390/1390**, integración **23/23**; typecheck/build y auditorías previas aprobados.

**Estado:** avance técnico de candidatos de evidencia, no aceptación de LANG-02, LANG-03 ni de soporte lingüístico completo. Los marcadores son heurísticos, pueden coincidir con subcadenas de palabras y requieren corpus representativo y evaluación de falsos positivos/recall. La cobertura de variantes regionales continúa separada.


## Evidencia adicional por variante — LNG-003F.1

El recolector de variantes pasa de 6/67 a **8/67 etiquetas regionales evaluadas** al añadir `zh-Hans` y `zh-Hant`. Se reconocen quince caracteres contrastivos propios por forma ortográfica, con spans literales y offsets UTF-16. El resultado no infiere `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-CN`, `zh-TW` ni `zh-HK`. Se mantienen `language.tag = und` y la abstención ante texto con ambas formas. Pruebas nuevas incorporadas; CI pendiente. RUNTIME-30 sigue en progreso y no se cierra.


## Subcapacidad runtime — auditoría estructural de controles bidi (2026-12-02)

- **Código:** `src/unicode-script-profile.ts`; integrada en la salida existente `profileUnicodeScriptAndDirection(...).direction.controlAudit`.
- **Comportamiento:** cuenta LRM/RLM/ALM; empareja aperturas de embedding/override con PDF; empareja LRI/RLI/FSI con PDI; detecta cierres sin apertura y aperturas que quedan abiertas al final del bloque.
- **Evidencia:** errores y offsets absolutos UTF-16; no reescribe texto, no corrige controles y no implementa el algoritmo UBA visual.
- **Pruebas añadidas:** cuatro casos a `tests/unicode-script-profile.test.mjs`; el archivo pasa de 17 a 21 tests declarados.
- **Commits:** implementación `1c3f558e761dcb70d6cdee29f4ae2bd7afff572c`; pruebas `ebcb42bc9da0e935220959d68705e9b3be871f2b`.
- **CI:** workflow #46801123633 en ejecución al registrar esta nota. Typecheck/build y suite deben observarse antes de declarar PASS.
- **Límite de aceptación:** esta mejora es una subcapacidad del perfil Unicode; no cierra RUNTIME-30 ni sustituye UBA, pruebas de bidi visual o validación por idioma/variante.


## Validación CI — controles bidi y corrección de suite (2026-12-02)

La revisión 2bd2f93b042d7a2640296337af37582f49469ea6 del workflow [Cross-area contract integration #46801357232](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46801357232) aprobó **Type-check and build Folder 1 independently** y **Run Folder 1 unit suite**. Incluye la auditoría estructural de controles bidi, los cuatro tests nuevos y el arreglo del verificador relativo/completivo.

Se corrigió scripts/verify-own-relative-complement-60.mjs porque contenía escapes literales de backtick e interpolación que causaban un SyntaxError al importar su suite. Commit del arreglo: 5d4108dff73ede1f5cccbefaebb938f21e6dcc77.

**Resultado global:** workflow #46801357232 concluyó con fallo en **Type-check and build Folder 3 independently**; las pruebas posteriores de Área 3 y la integración se omitieron. El estado de Carpeta 1 sí fue verde en typecheck/build y suite. RUNTIME-30 continúa abierto; esta mejora no equivale a aceptación integral de los 30 idiomas.

## Integración bidi al pipeline — CI #46801614344 (2026-12-02)

Se agregó un caso a tests/runtime-30-integration.test.mjs que procesa texto mixto inglés/hebreo mediante segmentTextDocument y buildCanonicalTextDocumentModel, y después invoca profileUnicodeScriptAndDirection. Verifica isolate equilibrado, isolate abierto, balance estructural y offsets absolutos UTF-16 sin alterar el texto.

**Evidencia CI:** [workflow #46801614344](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46801614344), commit faeac7968ca93625ef4c60aa913bba55de807785: typecheck/build de Carpeta 1 **success** y suite de Carpeta 1 **success**. El workflow completo no fue verde porque el typecheck de Carpeta 3 falló; no se ejecutaron las pruebas posteriores de Área 3 ni la integración cruzada. RUNTIME-30 permanece abierto.


## Extensión RUNTIME a los 97 tags catalogados — 2026-12-02

Se añadió una prueba al pipeline canónico que recorre 30 tags base y sus 67 variantes registradas (97 tags únicos). Por cada uno ejecuta segmentación de palabra y oración, verifica locale resuelto exacto sin fallback, reconstrucción literal, cobertura completa y spans UTF-16.

**CI:** [#46802028793](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46802028793), commit `711df27e8628c8e06c1088b5ca27d846c596a5fe`. Typecheck/build de Carpeta 1 **success**; suite completa de Carpeta 1 **success**. El workflow global presenta fallo en typecheck de Carpeta 3; no se declara integración global aprobada.

**Interpretación correcta:** los 97 recorridos prueban resolución técnica exacta de locales en el runtime de CI, no diferencias dialectales ni aceptación lingüística regional. Se emplea una muestra sintética del idioma base para cada tag. RUNTIME-30 sigue abierto; no aumentar aceptación por idioma/variante solo por locale exacto.

## Resultado RUNTIME-30 — API pública y puntuación candidata (2026-12-03)

Se añadió y exportó `processLanguageDocument(input)` desde `src/index.ts`. La operación ejecuta lectura TXT/Markdown con decodificación estricta, mapa byte↔UTF-16, segmentación estructural, modelo canónico, perfil de escritura/dirección por bloque, señales candidatas de puntuación y segmentación de grafema/palabra/oración. El idioma/variante debe declararlo el llamador; no se adivina ni se cambia mediante el script.

**Evidencia Área 1:** [workflow #47039021382](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039021382), commit probado `0a0298b3a63ee93c3391644cd096205fccea5adb`, **success**.
- Typecheck/build: PASS.
- Suite completa de Carpeta 1: **1.852/1.852 PASS**, 0 fallos.
- Casos del API de documento: 30/30 idiomas base, 90 recorridos de segmentación (30 documentos de fixture × 3 granularidades).
- Comprobaciones: locale exacto, evidencia de escritura, reconstrucción literal, cobertura, offsets UTF-16, rechazo de locale desconocido, Unicode combinante/emoji, mezcla de scripts, Markdown y tags regionales exactos.
- Puntuación candidata: 30 políticas de base y 10 pruebas focalizadas; signos específicos chinos/japoneses, árabes/urdu/persas, índicos, griego, español y tailandés, además de spans y límites.
- Auditoría de los 30 paquetes propios, verificación de muestras y preflight de corpus: PASS.

**Evidencia de integración cruzada:** workflow [#47039021369](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039021369), commit `0a0298b3a63ee93c3391644cd096205fccea5adb`, pendiente de cierre al registrar esta nota; build de las tres áreas y suites 1/2 ya pasaron, la suite 3 sigue activa.

## Interpretación y límites

El resultado anterior significa que el punto de entrada funcional procesa un documento de fixture por cada uno de los 30 idiomas base en CI. Los documentos de CI son sintéticos, no manuscritos humanos aportados por el propietario ni corpus empírico/humano, y no equivalen a aceptación lingüística gold.

Las capas de lectura, estructura, modelo canónico, escritura, offsets y orquestación se ejecutan dentro del código del proyecto. Grafema/palabra/oración siguen dependiendo de `Intl.Segmenter` e ICU/CLDR del host. Las reglas de puntuación son políticas candidatas internas de clasificación de señales, no un parser completo ni normas certificadas. Siguen pendientes reglas propias de separación de palabras y abreviaturas por idioma, cobertura de variantes regionales individual, detección automática, morfología, sintaxis, UBA visual y verificación de paridad Node/navegador/Android WebView/Electron.

**Contadores correctos al corte:**
- API pública end-to-end probada con fixtures: **30/30 idiomas base**.
- Recorridos de segmentación comprobados por esa suite: **90/90**.
- Políticas candidatas de puntuación declaradas/probadas: **30/30 idiomas base**.
- Suite Área 1: **1.852/1.852 PASS**.
- Aceptación integral RUNTIME-30: **sigue pendiente**; no convertir el 30/30 de fixtures en 30/30 aceptados.

## Última validación Área 1 — CI #47042538608

Workflow [#47042538608](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47042538608), commit `2299cd4dc11a147a94dcc0c392e10eb2f02b50b4`: type-check/build y **1.876/1.876 pruebas PASS**, benchmark, auditoría de los paquetes propios, verificación de muestras originales y preflight Tatoeba completados en success. Esta ejecución incluye el requisito de ID oficial en el importador Common Voice individual y sus fixtures actualizados. No representa descarga real de Common Voice ni cierre lingüístico humano de RUNTIME-30.

## Validación posterior de Área 1 — CI #47042102847

El workflow [#47042102847](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47042102847), commit `e5e3d4874083e05d7b008b5fc97b7aaf5b954842`, completó type-check/build y **1.874/1.874 pruebas** de Área 1, benchmarks, auditoría de paquetes propios, verificación de muestras y preflight Tatoeba en success. Esta evidencia cubre la suite del área, no aceptación lingüística humana ni cierre RUNTIME-30. No descargó paquetes Common Voice.

## Nueva validación runtime: puntuación numérica por locale (2026-12-03)

- Política candidata de puntuación: versión **0.2.0**.
- Separadores decimales y de agrupación: reglas explícitas para **30/30 idiomas base**.
- Prueba sistemática: cada política genera una señal decimal, una de agrupación y un terminador distinto; todos los spans comprueban UTF-16 absoluto.
- Integración en `processLanguageDocument`: ejemplos sintéticos completos en inglés, español, alemán, francés, árabe, urdu y chino.
- CI Área 1 [#47041788208](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47041788208): **1.872/1.872 PASS**, type-check/build/benchmarks y auditorías previas en success.

Los casos se mantienen como pruebas sintéticas y reglas candidatas; no se convierten en datos gold ni aceptación lingüística humana. El resultado de Área 1 no cierra por sí mismo RUNTIME-30 ni sustituye la comprobación de variantes o la paridad en todos los hosts.

## Cierre CI cruzado — RUNTIME-30 integrado con Áreas 2/3 (2026-12-03)

Workflow [Cross-area contract integration #47039021369](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039021369), commit probado `0a0298b3a63ee93c3391644cd096205fccea5adb`: **success**.
- Build/typecheck de Áreas 1, 2 y 3: PASS.
- Área 1: **1.852/1.852**.
- Área 2: **1.090/1.090**.
- Área 3: **2.303/2.303**.
- Integración real entre áreas: **23/23**.

Este resultado confirma que la nueva API y su contrato no rompieron las integraciones compartidas. No amplía por sí solo la precisión lingüística de los segmentadores ni cierra RUNTIME-30: se mantienen los límites descritos arriba (fixtures sintéticas, ICU/CLDR host-backed, reglas candidatas, variantes y análisis profundo pendientes).


## Validación actualizada de la API de documento — 2026-12-03

- Commit `2e69426a653867a2fb6183788b0e12caa71c8672` en `main`.
- CI Área 1 [#47056497086](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47056497086): **success**; type-check/build y **1.904/1.904 pruebas**, 0 fallos.
- API pública probada sobre **97/97 tags catalogados** (30 bases + 67 variantes), con un texto sintético del idioma base reutilizado para cada tag. Tres granularidades por tag = **291 recorridos**; locales exactos en palabra/oración; reconstrucción literal, cobertura y offsets UTF-16 contiguos.
- La política de puntuación queda declarada explícitamente como propia de la base o heredada; el test no valida dialectos ni reglas regionales específicas.
- La advertencia documental `unbalanced-bidi-controls:<nodeId>` se prueba con controles RTL equilibrados y un isolate sin cierre en Urdu; la evidencia conserva el offset UTF-16 absoluto.
- La integración cruzada [#47056497069](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47056497069) seguía en ejecución al registrar esta actualización; no atribuirle éxito hasta su resultado terminal.

**Contadores honestos:** fixture de API pública: 30/30 idiomas base y 97/97 tags ejecutados; reglas regionales propias revisadas: 0/67; aceptación lingüística integral RUNTIME-30: sigue pendiente. Los textos son fixtures sintéticos, no corpus humano ni evaluación gold. Permanecen las limitaciones de ICU/CLDR, detección automática, morfología, sintaxis, bidi visual y paridad entre hosts.


## Cierre de integración cruzada — RUNTIME-30 (2026-12-03)

El workflow [Cross-area contract integration #47056497069](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47056497069), sobre el commit de código `2e69426a653867a2fb6183788b0e12caa71c8672`, terminó **success**.

- Build/type-check de Carpetas 1, 2 y 3: PASS.
- Área 1: **1.904/1.904 pruebas PASS**.
- Área 2: **1.110/1.110 pruebas PASS**.
- Área 3: **2.303/2.303 pruebas PASS**.
- Integración real de contratos: **23/23 PASS**.
- La ingesta de recursos en Área 2 se marcó como parcial con brechas explícitas; no equivale a aceptación DATA-30.
- El commit posterior de documentación `0ae242253cf5c3124446015fb381c52fb43b9797` también pasó Área 1 [workflow #47056714667](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47056714667): **1.904/1.904**, build/type-check y auditorías en success. La integración cruzada correspondiente a ese commit estaba todavía en ejecución al actualizar esta bitácora.

La evidencia confirma que los contratos entre carpetas se mantienen compatibles; no promueve DATA-30 ni COMPRENSIÓN-30, y tampoco transforma las pruebas de fixtures de RUNTIME-30 en validación lingüística humana.


## Motor propio de palabra/oración — validación 2026-12-03

- Word: tokenización ortográfica propia para 27/30 idiomas base; chino (zh), japonés (ja) y tailandés (th) conservan fallback ICU/CLDR para palabras.
- Sentence: separación propia por candidatos para 30/30 políticas base, comprobada con dos unidades por política, reconstrucción literal y offsets UTF-16 contiguos.
- Grapheme: sigue host-backed con Intl.Segmenter; el audit de fronteras de grafema usado también por los motores propios de palabra/oración depende de ICU/CLDR.
- El adaptador canónico distingue backend propio, host e híbrido y la prueba verifica que no pierde la identidad al combinar bloques de idiomas distintos.
- CI Área 1 #47059268628: success, type-check/build y 1.912/1.912 pruebas PASS, 0 fallos.
- Integración cruzada #47059268648: success; build/type-check 1/2/3, Área 1 1.912/1.912, Área 2 1.110/1.110, Área 3 2.303/2.303, contratos 23/23.

**Limitaciones que no se promueven:** el tokenizador no analiza morfología, clíticos ni compuestos y los espacios vietnamitas no siempre equivalen a palabras léxicas; los límites de oración son candidatos no certificados. Las 67 variantes heredan el perfil base. No se ha validado detección automática, sintaxis, semántica, bidi visual, gold humano ni paridad multiplataforma. **RUNTIME-30 sigue abierto**.


## Validación adicional runtime 0.3.0 — tokenización numérica Unicode (2026-12-03)

- Motor `segmentLanguageText`: versión **0.3.0** en commit `b53a17aa966f3d2ff89314f855e61cbe358c3716`.
- Clasificación ortográfica de números: dígitos Unicode nativos, separadores decimales/agrupadores por locale, signo inicial, símbolo monetario prefijo/sufijo y sufijos porcentaje/por mil.
- Nuevos casos ejecutables: Tamil, Urdu, árabe, inglés, francés e hindi; reconstrucción literal y offsets UTF-16 absolutos.
- Área 1 CI [#47061471272](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47061471272): **success**, type-check/build, **1.913/1.913 PASS**, 0 fallos; benchmarks, auditoría de paquetes propios, verificación de muestras y preflight Tatoeba también en success.
- Integración cruzada [#47061471261](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47061471261): **success**; build/type-check de las tres áreas, Área 1 1.913/1.913, Área 2 1.110/1.110, Área 3 2.303/2.303, contratos 23/23.
- Alcance: pruebas sintéticas técnicas, no revisión lingüística gold. El runtime de grafemas continúa host-backed (Intl.Segmenter/ICU-CLDR); no se cierran morfología, sintaxis, detección automática, paridad multiplataforma ni aceptación de variantes regionales.
- Este workflow no ejecutó adquisición Tatoeba ni descarga de paquetes Common Voice; no se incrementan contadores de corpus real ni de importaciones locales.


## Validación de tokenización monetaria espaciada — 2026-12-03

- LNG-004A 0.3.2 añade sufijos monetarios/porcentuales tras espacio, NBSP o NNBSP sin alterar la fuente.
- Pruebas de tokenizador y API pública: importe francés `1 234,56 €`, además de importes con cifras nativas y signos en Tamil, Urdu, árabe e hindi.
- Área 1 CI [#47065399722](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47065399722): **success**, type-check/build y **1.915/1.915 PASS**, 0 fallos; benchmark y auditorías aprobados.
- Integración cruzada [#47065399744](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47065399744): **success**, Área 1 1.915/1.915, Área 2 1.110/1.110, Área 3 2.303/2.303 y contratos 23/23.
- La prueba valida cableado/segmentos/offsets, no comprensión numérica ni gold lingüístico.


## Cierre de integración — privacidad Common Voice y contratos (2026-12-03)

- Protección de CLI: el preparador privado rechaza `--output-root` y `--overwrite` repetidos.
- Importadores Common Voice: la ruta individual, por lotes y el generador de manifiesto rechazan `--overwrite` repetido, con tres regresiones independientes.
- Test de symlink de la raíz `acquired/` aislado en un repositorio temporal: no modifica la raíz del checkout compartido durante la ejecución paralela.
- Área 1 [#47067350196](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47067350196): **1.919/1.919 PASS**, 0 fallos.
- Common Voice [#47067350239](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47067350239): **32/32 PASS** y lector **7/7 PASS**.
- Integración cruzada [#47067350314](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47067350314): Área 1 1.919/1.919, Área 2 1.110/1.110, Área 3 2.303/2.303, contratos 23/23; resultado **success**.
- La CI no ejecutó descargas Tatoeba/Common Voice en vivo. No se incrementa el contador de corpus importado localmente.


## Validación del helper privado unificado — 2026-12-03

- `ensurePrivateOutputDirectory` crea cada nivel nuevo con `0700`; temporales/manifiestos/modelos se mantienen en `0600`; directorios existentes conservan permisos/ACL.
- Escritores migrados: Tatoeba, preparación privada, manifiesto externo, perfiles n-gram y Common Voice individual/por lotes.
- Área 1 [#47069944826](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47069944826): **1.922/1.922 PASS**.
- Common Voice [#47069944607](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47069944607): **35/35 PASS**, lector 7/7.
- Windows launcher [#47069944508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47069944508): **success**.
- Integración global [#47069944676](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47069944676): Área 1 1.922, Área 2 1.110, Área 3 2.303, contratos 23/23; **success**.
- Sin descarga/importación persistente de corpus en esta ejecución; no aumentar los contadores de datos adquiridos localmente.

## Cierre técnico adicional — LNG-004A 0.3.3 e importadores Common Voice — 2026-12-03

### Segmentación de importes Unicode

- Motor `segmentLanguageText`: **0.3.3**.
- Añadida la conservación de una divisa inicial separada de la cantidad por un único espacio ordinario, NBSP o NNBSP.
- Cobertura añadida en Urdu, Tamil, francés e integración pública de documento, con validación de reconstrucción literal y offsets UTF-16 absolutos.
- Espacios repetidos no se absorben como parte de un solo importe.

### Integridad de paquetes Common Voice

- El generador de manifiestos rechaza selectores `--languages` con elementos vacíos, sin corregirlos silenciosamente.
- Los importadores batch e individual verifican independientemente que cada paquete del catálogo mantenga un locale base exacto (`locale === languageBase`).
- Pruebas sintéticas demuestran el rechazo de `ta-IN` introducido por manipulación del catálogo local; la importación individual falla antes de crear el JSONL.

### Validación automatizada observada

- Área 1 [#47072448845](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47072448845): **success**, type-check/build, **1.926/1.926 PASS**, 0 fallos; benchmarks y auditorías también aprobados.
- Common Voice [#47072448699](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47072448699): **37/37 PASS**, lector **7/7 PASS**, 0 fallos.
- Integración cruzada del commit probado [#47072448809](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47072448809): estaba en ejecución al registrar este corte; no atribuirle éxito hasta que termine.
- La integración cruzada de la API pública LNG-004A en el commit anterior [#47071557533](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47071557533) terminó en **success**, con Área 1 1.924/1.924, Área 2 1.110/1.110, Área 3 2.303/2.303 y contratos compartidos 23/23.

### Contadores y límites

No se descargaron ni persistieron nuevos paquetes Common Voice/Tatoeba en el equipo del propietario; no se incrementa el volumen real de corpus adquirido/importado. La prueba de importes es técnica y sintética, no una evaluación de interpretación monetaria. RUNTIME-30 sigue abierto por revisión humana/gold, reglas morfosintácticas, locales regionales, detección automática y paridad multiplataforma. El 30/30 de fixtures sigue siendo cobertura de ejecución, no aceptación lingüística gold.

## Validación final del lote de seguridad Common Voice — 2026-12-03

El control de paquete base exacto se aplica ahora desde importación hasta lectura streaming:

- Auditor Common Voice: el resumen y sus registros deben coincidir con la fila de catálogo oficial; sourceLocale debe ser igual a languageBase; ID y URL oficiales obligatorios.
- Manifiesto maestro: rechaza locales regionales o metadatos de paquete ausentes.
- Lector streaming: valida todos los paquetes Common Voice contra el catálogo local (incluidas las filas de catálogo), verifica hashes antes de exponer registros y exige que el registro mantenga la identidad declarada.

**CI terminal:** Área 1 [#47073617274](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47073617274) **success**, type-check/build, **1.930/1.930** pruebas y benchmarks; Common Voice [#47073617357](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47073617357) **success**, **38/38** pruebas de importación/auditoría y **9/9** del lector; integración cruzada [#47073617305](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47073617305) **success**, Área 1 1.930/1.930, Área 2 1.110/1.110, Área 3 2.303/2.303 y contratos 23/23.

**Contadores honestos:** no hay nueva descarga ni persistencia de corpus Common Voice/Tatoeba en esta ejecución. RUNTIME-30 sigue sin aceptación lingüística gold; 30/30 de fixtures no implica calidad humana validada ni equivalencia entre variantes. También siguen pendientes la revisión lingüística, la morfología/sintaxis avanzada, la detección automática y la paridad multiplataforma.


## Integración de indicios multilingües en el runtime público — 3 de diciembre de 2026

Se amplió `processLanguageDocument` (motor 0.3.0) para ejecutar `collectLanguageEvidenceCandidates` en cada bloque terminal del documento y devolver `languageEvidenceProfiles[]`.

- El procesamiento base sigue usando el locale explícito del propietario/llamador.
- Cada bloque recibe candidatos de las 30 lenguas por escritura y marcadores léxicos.
- Se conservan fragmentos de evidencia y offsets UTF-16 absolutos.
- Los candidatos nunca asignan idioma: su campo oficial permanece `und`; la detección automática sigue sin implementarse.
- Nueva regresión integrada: documento Markdown con un párrafo español y otro inglés, comprobando indicios separados por bloque, spans literales y abstención.

La cobertura de esta mejora se verificará en CI con la suite completa de Área 1 y la integración cruzada. No convertir los candidatos heurísticos en detección calibrada ni en aceptación lingüística gold.


## Selector provisional integrado por bloque — motor 0.4.0

Se conectó `selectProvisionalLanguageCandidate` al runtime público por cada bloque terminal. Además de indicios y spans literales, la salida entrega un posible candidato únicamente cuando hay evidencia suficiente, separación mínima y texto de longitud adecuada. Si no se cumplen los criterios, devuelve abstención explícita.

El campo oficial del bloque y del documento permanece `und`; la llamada conserva el idioma explícito solicitado para el procesamiento, no corrige ni reasigna el manuscrito. La función, umbrales y tipos del selector quedan exportados desde `src/index.ts`.

La prueba multilingüe utiliza dos párrafos suficientemente extensos en español e inglés y exige pistas provisionales distintas, con abstención de asignación en ambos. Para las 30 muestras base se comprueba que cada bloque termina en candidato provisional o abstención explícita sin convertirlo en una detección certificada.


## Validación de evidencia y selección provisional por bloque — 3 de diciembre de 2026

El runtime 0.4.0 integra indicios multilingües y selección provisional por cada bloque terminal. El resultado puede ser `candidate` o `abstained`, y conserva `language.tag = und`; el tag explícito del documento no se modifica. El selector y sus tipos quedan exportados desde `src/index.ts`.

El test público también procesa los separadores decimal/agrupación y terminadores definidos por las 30 políticas, comprobando la reconstrucción literal y los rangos UTF-16.

**CI terminal del commit funcional ad66366226be73895884198c5ec1abf796d21103:**
- Área 1 [#47126217970](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47126217970): success; type-check/build, **1.940/1.940 pruebas**, auditoría de paquetes y muestras originales aprobadas.
- Integración cruzada [#47126218115](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47126218115): success; Área 1 **1.940/1.940**, Área 2 **1.117/1.117**, Área 3 **2.303/2.303**, contratos **23/23**.

**Contadores honestos:** 30/30 idiomas ejecutados técnicamente en muestras/fixtures; 30/30 políticas numéricas/puntuación recorridas por la API pública; candidatos provisionales por bloque con abstención explícita. No equivale a aceptación gold, detección automática calibrada ni comprensión morfosintáctica completa. RUNTIME-30 permanece abierto para revisión lingüística humana, morfología/sintaxis más profundas, variantes regionales y paridad multiplataforma.


## Advertencia de discrepancia provisional por bloque — motor 0.4.1

Se añadió `provisional-language-candidate-differs-from-declared-locale:{blockId}:{candidate}` a `warnings` cuando un bloque supera el selector provisional y su candidato difiere del locale declarado. La nueva regresión usa un documento de dos párrafos español/inglés: exige candidato español e inglés por separado, una única advertencia para el párrafo inglés y conserva `language.tag = und` en ambas selecciones. La advertencia no reasigna idioma ni modifica texto.


## Cierre de validación del runtime multilingüe 0.4.1 — 3 de diciembre de 2026

El runtime procesa cada bloque con perfiles de escritura/puntuación, evidencia léxica multilingüe, selección provisional conservadora y aviso cuando el candidato fuerte difiere del locale declarado. La alerta identifica el bloque y el candidato; no asigna ni modifica idioma.

**CI terminal del commit funcional `efa7894603780b2ae228d091a2ecbe0a0f34ee37`:**
- Área 1 [#47126900704](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47126900704): success; type-check/build, **1.940/1.940 pruebas**, auditoría de paquetes y muestras originales aprobadas.
- Integración cruzada [#47126900221](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47126900221): success; Área 1 **1.940/1.940**, Área 2 **1.117/1.117**, Área 3 **2.303/2.303**, contratos **23/23**.

**Límites:** cobertura funcional técnica de muestras/fixtures 30/30, no certificación lingüística gold. La detección automática final, morfología/sintaxis completas, validación por variantes, revisión humana y paridad multiplataforma permanecen pendientes.


## Corrección de abreviaturas por idioma — 3 de diciembre de 2026

- Política de puntuación: versión **0.2.1**; runtime público: versión **0.4.1**.
- Sustituido el escaneo limitado a letras/marcas/puntos por comparación acotada contra las formas de abreviatura realmente declaradas por cada política.
- La corrección reconoce signos internos como gershayim en abreviaturas hebreas y marcadores numéricos como nº, sin ampliar coincidencias a subcadenas incrustadas en otras palabras.
- Pruebas unitarias: cada entrada de las 27 listas de abreviaturas configuradas, con verificación de cada punto suprimido, terminador final y offsets UTF-16.
- Pruebas de integración: API processLanguageDocument en las 27 políticas que tienen abreviaturas.
- La política es candidata y no gold; las 3 políticas restantes no declaran todavía inventario de abreviaturas. No se afirma cobertura dialectal/variantes ni revisión humana.


## Cierre CI — corrección de abreviaturas multilingües (3 de diciembre de 2026)

Código probado: commit 3e88ad5ede49ce4f4aac7e1cf4250343ca5ec3a3.

- Área 1 [#47129372539](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47129372539): success; build/type-check y **1.942/1.942 pruebas**, 0 fallos; auditoría de los 30 paquetes propios, muestras originales y preflight aprobados.
- Integración cruzada [#47129372576](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47129372576): success; Área 1 **1.942/1.942**, Área 2 **1.135/1.135**, Área 3 **2.303/2.303**, contratos **23/23**, builds y auditoría QA completados.
- Cobertura de abreviaturas: **156/156 entradas** en las 27 políticas que contienen una lista; 3 políticas aún no tienen abreviaturas configuradas.
- Los pasos live Tatoeba/Common Voice se omitieron; no se importó corpus externo en estas ejecuciones.

Resultado: la corrección de abreviaturas queda integrada y validada por CI propio y transversal. Sigue siendo política candidata; no equivale a revisión gold ni a validación de variantes.


### Control contra falsos positivos por subcadena

La prueba negativa recorre las 156 abreviaturas configuradas en 27 políticas y las coloca en dos contextos incrustados (prefijo alfanumérico y sufijo alfanumérico): **312 contextos de borde**. Ninguno debe activar la supresión known-abbreviation. Se mantienen las comprobaciones de spans UTF-16.


## Corrección de tokens abreviados punteados — 3 de diciembre de 2026

La regresión negativa detectó una colisión real entre la abreviatura rusa punteada т.д. y su fragmento final д. Se endurecieron ambos límites: un punto inmediatamente unido a letras a izquierda y derecha pertenece a la misma forma punteada y no permite resolver una abreviatura más corta dentro de ella.

- Runtime público: **0.4.2**; política de puntuación: **0.2.2**.
- El reconocimiento positivo de las 156 abreviaturas completas se conserva.
- Los 312 contextos negativos ahora comprueban ambos lados de cada entrada sin permitir la coincidencia interna.
- Se mantienen spans UTF-16 y texto fuente inalterado.

La corrección quedó aceptada técnicamente por CI: Área 1 #47130670610 success (1.943/1.943) e integración transversal #47130670667 success (Área 1 1.943, Área 2 1.135, Área 3 2.303, contratos 23/23). El commit intermedio ae283f5 falló el control negativo por el caso ruso; el commit 62d8b80 lo corrige y es el que se utilizó para estas ejecuciones terminales.


## CI terminal del runtime 0.4.2 — límites de abreviaturas punteadas

- Área 1 [#47130670610](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47130670610): **1.943/1.943 PASS**, cero fallos; build, auditorías y muestras 30/30 en success.
- Integración transversal [#47130670667](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47130670667): Área 1 **1.943/1.943**, Área 2 **1.135/1.135**, Área 3 **2.303/2.303**, contratos **23/23**; workflow success.
- Positivo: **156/156 abreviaturas** en 27 políticas; negativo: **312/312 contextos** de borde.
- Sin nueva adquisición de corpus externo en los pasos live (omitidos).

Se corrige explícitamente el estado provisional anterior: la versión 0.4.2/política 0.2.2 sí tiene aprobación terminal de CI para las comprobaciones técnicas indicadas. Esto no equivale a validación lingüística gold ni revisión de variantes.


## Corrección de comillas rectas al final de oración — 3 de diciembre de 2026

- Se encontró un defecto en la segmentación: comillas rectas simples y dobles inmediatamente después de un terminal impedían confirmar la frontera porque no pertenecen a las categorías Unicode de cierre Pe/Pf.
- El analizador de puntuación y el segmentador consumen ahora esas dos comillas cuando siguen inmediatamente al terminador.
- Regresiones directas: inglés (comillas dobles/simples), francés (dobles) y chino (sin espacio después de la cita).
- Regresión de API pública: processLanguageDocument, con reconstrucción exacta y rangos UTF-16 literales.
- Versiones: segmentador **0.3.5**, runtime **0.4.3**.

La corrección preserva texto y offsets; no equivale a detección de diálogo ni análisis literario de comillas.


### Ajuste de contexto para comillas rectas

La revisión de la primera regresión detectó que una comilla simple precedida por espacio puede abrir, no cerrar, la siguiente cita. El ensamblador ahora procesa en dos fases: primero cierres tipográficos y comillas rectas adyacentes al terminal; después, espacios. Una comilla recta tras espacio queda al inicio del próximo segmento. Las regresiones de inglés cubren los dos contextos.


## CI terminal — comillas rectas (3 de diciembre de 2026)

- Commit aceptado: b851d047fbd17445c8c16eeaa0fc27b87536ce6f.
- Área 1 workflow #47132485917: success, 1.945/1.945 PASS, cero fallos.
- Integración transversal workflow #47132486105: Área 1 1.945/1.945, Área 2 1.135/1.135, Área 3 2.303/2.303, contratos 23/23, workflow success.
- La primera iteración a91b7ea falló 2 pruebas por absorber la comilla de apertura tras un espacio; el arreglo de b851d04 pasa las regresiones.
- Sin nueva adquisición live de corpus externo (pasos omitidos).

Resultado: runtime público 0.4.3 y segmentador 0.3.5 integrados y validados técnicamente. No equivale a evaluación humana gold de oraciones o diálogo.


## Matriz multilingüe de comillas rectas — 3 de diciembre de 2026

- Las 30 políticas base prueban ambas comillas rectas (simple/doble) justo después de su terminador configurado: 60 casos directos del segmentador y 60 casos por processLanguageDocument.
- Se comprueban exactamente dos oraciones, reconstrucción literal y rangos UTF-16 absolutos.
- La comilla de apertura tras un espacio permanece en el segmento siguiente; no se confunde con un cierre.
- La matriz se suma a las pruebas inglesas/francesas/chinas específicas, no reemplaza revisión tipográfica humana.


## Cierre CI transversal — matriz de comillas de 30 idiomas (3 de diciembre de 2026)

- Commit de pruebas: 15d7babdb7d9d2a8bcc131ade1ed681d1cae53d0. Main actual validado: 5ae30ad0a1ef3364bcb2beb8adae527f4be237ef (incluye DATA-111 del Área 2).
- Área 1 [#47133324009](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47133324009): **1.947/1.947 PASS**.
- Integración transversal [#47133336874](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47133336874): Área 1 **1.947/1.947**, Área 2 **1.141/1.141**, Área 3 **2.303/2.303**, contratos **23/23**, workflow success.
- Integración específica Área 2→Área 3 [#47133336759](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47133336759): Área 2 **1.141/1.141**, Área 3 **2.303/2.303**, contratos **16/16**, workflow success.
- Matriz de comillas: 30 idiomas × dos comillas × segmentador local/API pública = **120 contextos nuevos**, todos aprobados.
- Los nuevos pasos live Tatoeba/Common Voice quedaron omitidos; esta ejecución no incorporó corpus externo adicional.

La evidencia CI valida compatibilidad técnica en el HEAD de main indicado. No eleva los corpus sintéticos a gold, no certifica cobertura de variantes, ni completa análisis morfológico/sintáctico o detección final de idioma. Runtime **0.4.3** sigue siendo una base integrada, no cierre total de RUNTIME-30.


## Fixtures de selección provisional — 30 idiomas base (3 de diciembre de 2026)

- Añadido un caso léxico controlado para cada uno de los 30 idiomas, con cuatro marcadores del catálogo, repetición suficiente para el umbral mínimo y exigencia de ventaja de dos marcadores frente al siguiente candidato.
- Cada caso exige candidato esperado, language.tag = und, revisión independiente, variantes no evaluadas y spans UTF-16 exactos.
- Son fixtures sintéticos derivados del inventario del propio selector; no demuestran precisión/recall, competencia nativa ni calibración automática.
- Pendiente: corpus de evaluación independiente y humano/gold por idioma/variante, con holdout documental y métricas de abstención/falsos positivos.


## CI terminal — selector provisional de idioma, fixtures 30/30 (3 de diciembre de 2026)

- Commit de pruebas: 966686f86294787bcf39f378196c76ae36d6a87d.
- Área 1 [#47134565926](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47134565926): **1.948/1.948 PASS**, cero fallos.
- Integración transversal [#47134565907](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47134565907): Área 1 **1.948/1.948**, Área 2 **1.141/1.141**, Área 3 **2.303/2.303**, contratos **23/23**, workflow success.
- Los 30 fixtures sintéticos seleccionan el idioma de marcador esperado con la separación mínima. En todos, idioma oficial = und, revisión independiente obligatoria, sin detección de variantes y offsets UTF-16 literales.
- Límite explícito: el test usa marcadores curados por el mismo motor y no es gold ni evaluación lingüística independiente. No hay autorización para asignación automática.
- Pasos live de Tatoeba/Common Voice omitidos; no hay nueva importación externa en esta ejecución.


## Abstención en ambigüedad y escritura compartida — 3 de diciembre de 2026

- Añadida regresión de bloque mixto inglés/español con marcadores equilibrados: el selector debe abstenerse por insufficient-separation.
- Añadida regresión árabe/persa/urdu con escritura compartida y dos marcadores débiles: debe abstenerse por insufficient-marker-evidence.
- Ambos casos exigen candidato nulo y language.tag = und. Casos sintéticos de seguridad conservadora; no validan mezcla de idiomas en corpus naturales.


## CI terminal — controles de abstención del selector (3 de diciembre de 2026)

- Código probado: fffbdda0c30ad5e07c68673455b332cd583394bb.
- Área 1 [#47135354453](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47135354453): **1.950/1.950 PASS**, cero fallos.
- Integración transversal [#47135354449](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47135354449): Área 1 **1.950/1.950**, Área 2 **1.141/1.141**, Área 3 **2.303/2.303**, contratos **23/23**, workflow success.
- Positivo: candidato esperado en fixtures controlados de los 30 idiomas base, con revisión y sin asignación oficial.
- Negativo: mezcla equilibrada inglés/español se abstiene por insufficient-separation; escritura árabe compartida ar/fa/ur se abstiene por insufficient-marker-evidence. Ambos mantienen idioma und.
- Sin adquisición live ni importación de corpus externo en esta ejecución (pasos omitidos).

Este CI verifica el contrato conservador del selector, no su precisión en corpus real. La detección definitiva, la calibración y la validación gold siguen pendientes.


## Cierre integrado — puntuación, variantes regionales y codificaciones documentales (3 de diciembre de 2026)

### Trabajo ejecutado en Área 1
- Añadida prueba pública `runtime-30-punctuation-integration`: 30/30 idiomas base, con señal final, recorrido de oración, reconstrucción y offsets UTF-16. Tailandés es una excepción de fixture sin puntuación final; no se introduce un terminador artificial.
- Añadida regresión de abreviaturas para 27 políticas base que declaran formas abreviadas; el punto final se mantiene como señal de pausa/abreviatura, no como límite de oración.
- Añadida comprobación de las 67 variantes regionales registradas: cada una declara herencia de política base y conserva los spans absolutos; no se afirma que tenga reglas regionales independientes.
- Añadida prueba end-to-end de seis codificaciones (UTF-8, UTF-16LE/BE, UTF-32LE/BE y Windows-1252) a través del runtime público. Reconstrucción y offsets comprobados también con emojis/caracteres suplementarios.
- Extendida la prueba de conectores franceses a U+2011 (guion de no separación) en `arc‑en‑ciel`.

### Defecto de UTF-32 corregido

El lector y el mapa byte↔UTF-16 ya admitían UTF-32, pero el modelo canónico lo rechazaba por una lista de codificaciones/BOM incompleta y por esperar dos bytes en lugar de cuatro. Se corrigieron `isEncoding`, `isBom` y `expectedBom` en `1/src/canonical-document-model.ts`. La regresión ahora pasa para UTF-32LE y UTF-32BE con caracteres suplementarios, sin debilitar las comprobaciones de mapa ni de límites.

### Validación reproducida

- Área 1 [workflow #47163141895](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47163141895): build/type-check; **2.031/2.031 PASS**, cero fallos.
- Integración transversal [workflow #47163141152](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47163141152): Área 1 **2.031/2.031**, Área 2 **1.143/1.143**, Área 3 **2.303/2.303**, integración real **23/23**; **5.500/5.500 PASS**, workflow `success`.
- Head validado: `7fc3a71f9c1f36448997b82dce6e38d2aabedca1` (main).

Estos resultados acreditan ejecución técnica de los contratos y fixtures citados, no la aceptación lingüística integral de RUNTIME-30. Las muestras siguen siendo de regresión; quedan pendientes revisión nativa/gold, calibración de detección, reglas morfológicas/sintácticas, normas regionales independientes y paridad de los hosts objetivo.

## Actualización RUNTIME-30 — motor Unicode, léxico y cobertura regional técnica (3 de diciembre de 2026)

### Cambios ejecutables y pruebas

- `src/unicode-grapheme-segmentation.ts` mantiene el conteo de indicadores regionales de forma incremental al recorrer el texto. GB12/GB13 evita el recuento retrospectivo repetido que hacía cuadrático el procesamiento de tiras largas de banderas.
- `tests/unicode-grapheme-uax29-conformance.test.mjs` conserva la comprobación oficial de UAX #29 Unicode 18.0.0 (853 casos) y añade una regresión de estrés con 32.768 indicadores regionales que deben producir 16.384 grafemas, con offsets UTF-16 exactos.
- `processLanguageDocument` ya tiene una prueba contractual del camino de léxico propio para las 30 bases. Verifica la selección del motor, la coincidencia del lema fixture y la reconstrucción literal con offsets UTF-16; las entradas de esa prueba son sintéticas y no se consideran léxico nativo aprobado ni datos gold.
- La cobertura de las 97 etiquetas catalogadas comprueba resolución de locale y aceptación técnica del contrato de léxico con variante exacta. No prueba diferencias dialectales, naturalidad, frecuencia ni calidad lingüística regional; el contador de aceptación regional sigue en **0/97**.
- El runtime declara grafemas propios UAX #29/Unicode 18.0.0; palabras con segmentación ortográfica propia y léxico revisado opcional para las 30 bases; y límites de oración propios como candidatos de puntuación. El fallback de palabras basado en ICU/CLDR permanece para chino, japonés y tailandés cuando no se suministra léxico revisado. Las políticas de oración siguen pendientes de evaluación competente.

### Validación CI reproducida

- Área 1 [workflow #47186321238](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47186321238), commit `537a39e2ca4b855806595235bd663c9b53bdc1d0`: TypeScript/build, suite y benchmark, auditoría de paquetes propios, verificación de muestras y preflight completados en `success`.
- La suite registró **2.068/2.068 PASS**, cero fallos. Incluye la prueba del camino léxico para 30 bases, la comprobación de las 97 etiquetas y el estrés Unicode de 32.768 indicadores.
- Los pasos live de descarga/expansión de Tatoeba y Common Voice se omitieron en esta ejecución. Esto no borra la adquisición temporal previa documentada en `INFORME_ESTADO_CORPUS_EXTERNO_2026-12-03.md`; tampoco representa una nueva importación ni una nueva ejecución de entrenamiento.
- La integración transversal del mismo commit se verificaba por separado al registrar esta actualización; no se declara verde antes de que finalice.

### Límite de cierre

Estos resultados prueban contratos y ejecución técnica en CI, no la aceptación lingüística integral. Se mantienen **0/30 idiomas aceptados integralmente y 0/97 variantes aceptadas integralmente** hasta disponer de revisión nativa, corpus independiente/gold y evidencia por idioma/variante. Siguen pendientes la evaluación de precisión/recall, reglas regionales independientes, detección automática calibrada, morfología/sintaxis profundas, UBA visual completa y paridad comprobada en Node, navegador, Android WebView, Electron, Windows y macOS.

## Integración transversal completa — CI 47187333290 (3 de diciembre de 2026)

- Commit validado: `d0c2a9e603fc7daf63c2f6439c4dc7ed622db372`.
- [Cross-area contract integration #47187333290](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47187333290): builds independientes de Áreas 1, 2 y 3; auditoría de los 30 paquetes propios; verificación de muestras base; ingestión local en Área 2; auditoría del corpus QA; tres suites y pruebas de integración real, todo en `success`.
- Resultados: Área 1 **2.068/2.068**, Área 2 **1.156/1.156**, Área 3 **2.384/2.384**, integración real **23/23**; total **5.631/5.631**, cero fallos.
- La verificación de corpus QA cubre borradores sintéticos propios (30 idiomas/97 variantes) y no los transforma en evaluación humana gold. No se ejecutó una descarga live adicional de Tatoeba/Common Voice en la suite de Área 1.
- Esta validación acredita el contrato técnico compartido de ese commit. Se mantiene el límite de aceptación RUNTIME-30 indicado arriba: **0/30 idiomas con aceptación lingüística integral y 0/97 variantes con aceptación lingüística integral** hasta completar revisión nativa e independiente.



## Validación 30 bases + 67 variantes — CI cruzada, 2026-12-03

La revisión `236d54bb3d2341d229c073596f135808999c4cf0` pasó [Área 1 #47205691979](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47205691979) y [Cross-area #47205691789](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47205691789), ambas en **success**. Área 1: type-check/build y **2.112/2.112 PASS**; Área 2: **1.167/1.167 PASS**; Área 3: **2.487/2.487 PASS**; integración real entre las tres áreas: **23/23 PASS**. Se ejecutó el test `RUNTIME-30 no mezcla las 67 variantes BCP 47 declaradas al usar léxicos exactos sin ICU`: cada tag regional aceptado atraviesa `processLanguageDocument` con su léxico asociado a la variante exacta e `Intl.Segmenter` desactivado.

Esta evidencia comprueba el enrutamiento de locale, el recorrido del runtime propio y la preservación de texto/offsets para los 67 tags catalogados. No valida que esas variantes sean dialectos equivalentes ni constituye revisión nativa/gold, corpus real, ni aprobación lingüística de las muestras. Los paquetes léxicos AI-assisted mantienen su estado `pending-native-speaker-review` y no se promovieron al runtime.


## Cierre técnico de offsets y auditoría bidi — 2026-12-03

Se consolidó en `main` la protección de offsets absolutos seguros y la visibilidad de controles direccionales explícitos:

- `src/language-punctuation-policy.ts` rechaza la suma `startUtf16 + text.length` cuando excede `Number.MAX_SAFE_INTEGER` antes de generar cualquier span; la política de puntuación queda en **0.2.5**.
- `src/unicode-script-profile.ts` queda en motor **0.2.1**: distingue LRO/RLO, conserva hasta 256 ubicaciones de sobreescritura y limita las incidencias a 1.024 ubicaciones; `issueCount`/`omittedIssueCount` informan el total sin que `balanced` dependa del límite.
- `processLanguageDocument` emite la advertencia `bidi-directional-overrides:<nodeId>` cuando un bloque contiene LRO/RLO; el texto fuente no se modifica y `balanced` sigue significando solo balance estructural, no seguridad visual.
- Los adaptadores `collectLanguageEvidenceCandidates` y `collectLanguageEvidenceBySentence` heredan `source-offset-overflow` del perfil base y ahora lo tienen probado antes de emitir candidatos, spans u oraciones.
- Cobertura nueva: overflow en puntuación, perfil Unicode, candidatos y evidencia por oración; LRO y RLO, offsets absolutos, presupuesto de 256 ubicaciones y prueba por la API pública y por integración.

**Validación:** [Área 1 #47207828215](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47207828215) y [Cross-area #47207828220](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47207828220), revisión `af1e0f65dabc5beee87cec9e3923051a6ef97331`, ambas en **success**. Type-check/build y benchmarks aprobados; Área 1 **2.119/2.119**, Área 2 **1.167/1.167**, Área 3 **2.498/2.498**, integración real **23/23**, cero fallos.

**Límites:** la auditoría bidi no implementa UAX #9 ni decide la disposición visual; un control LRO/RLO se reporta, no se elimina ni se reinterpreta. Las pruebas usan fixtures propias, no son evaluación gold ni aprobación lingüística. RUNTIME-30 sigue abierto para revisión nativa por idioma/variante, detección calibrada, morfología/sintaxis y paridad de los hosts objetivo.


## Validación técnica terminal — RUNTIME-30 hardening 0.6.4 — 2026-12-03

Commit probado `68e359c0f7c31654a8812d828943b81b0a71f05e`:

- [Área 1 #47208706712](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47208706712): **2.120/2.120 PASS**, type-check/build, benchmarks, auditoría de paquetes propios, muestras y preflight completados.
- [Integración cruzada #47208706693](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47208706693): Área 1 **2.120/2.120**, Área 2 **1.172/1.172**, Área 3 **2.499/2.499**, integración contractual **23/23**; todo en success.
- Contratos versionados: runtime público 0.6.4, perfil Unicode/bidi 0.2.1, política de puntuación 0.2.5, segmentador 0.4.5 y adaptador canónico 0.2.6.
- La protección de offsets cubre puntuación y adaptadores de evidencia. El audit bidi diferencia LRO/RLO, limita ubicaciones a 256 y la lista de incidencias a 1.024, manteniendo conteos completos y advertencias del documento.

**Estado global:** validación técnica aprobada, pero RUNTIME-30 sigue abierto hasta completar revisión nativa/gold por idioma y variante, calibración de detección, morfología/sintaxis profundas, UBA visual y paridad Android WebView/Electron/Windows/macOS. No promover borradores IA ni fixtures sintéticas a datos revisados.


## Endurecimiento del puente de léxicos aprobados — 3 de diciembre de 2026

Se reforzó `src/language-approved-lexicon-package.ts` para que la copia defensiva de los recursos sea coherente con los bytes realmente entregados:

- El presupuesto de bytes se valida leyendo la longitud mediante el getter intrínseco de `Uint8Array`, antes de reservar la copia. Una propiedad propia `byteLength` no puede falsear el límite.
- La captura utiliza getters intrínsecos de `buffer`, `byteOffset` y `byteLength`, crea una vista de longitud fija y copia únicamente ese rango. No invoca `.slice()` del objeto suministrado ni confía en métodos sobrescribibles.
- Se rechazan búferes `SharedArrayBuffer`, cuya memoria puede modificarse concurrentemente, y vistas con el `ArrayBuffer` desconectado.
- Se conserva la compatibilidad con subrangos válidos de `Uint8Array`; el hash se calcula sobre el contenido exacto de la vista.

Regresiones añadidas en `tests/language-approved-lexicon-package.test.mjs`:
1. Longitud real sobredimensionada con `byteLength` propio falseado.
2. Método `.slice()` sobrescrito que intenta suplantar los bytes firmados.
3. Copia correcta de una vista parcial con prefijo y sufijo ajenos.
4. Rechazo de memoria compartida.
5. Rechazo de un `ArrayBuffer` desconectado.

### Validación reproducida

Commit de código y pruebas: `7572be903b64411f0f7889cf455d54e7ab215efc`.

- [Área 1 #47218078432](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47218078432): **2.146/2.146 PASS**, cero fallos; TypeScript/build, normalización Unicode, tablas generadas, auditoría de paquetes lingüísticos, muestras base y benchmark aprobados.
- [Integración transversal #47218078408](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47218078408): Área 1 **2.146/2.146**, Área 2 **1.179/1.179**, Área 3 **2.499/2.499**, contratos **23/23**; total **5.847/5.847 PASS**, workflow `success`.

### Límite de aceptación

Esto cierra el defecto de captura e integridad de los recursos léxicos, no la aceptación lingüística integral. RUNTIME-30 permanece en **0/30 idiomas aceptados integralmente** y la cobertura regional en **0/97 variantes aceptadas integralmente** hasta disponer de evaluación independiente, revisión nativa/gold, detección calibrada, morfología/sintaxis profundas y paridad verificada en Android WebView, Electron, Windows y macOS. Las pruebas de esta entrega son técnicas y no convierten borradores sintéticos en datos humanos o gold.


## Captura estable de bytes de entrada y auditoría bidi lineal — 3 de diciembre de 2026

### Implementación

- Se añadió `src/uint8-array-snapshot.ts`, una utilidad común para capturar una vista `Uint8Array` mediante getters intrínsecos de TypedArray. Comprueba la longitud real antes de asignar memoria, copia exactamente el rango `byteOffset/byteLength` y no invoca métodos del objeto recibido como `.slice()` o `.subarray()`.
- La captura acepta vistas `Uint8Array` válidas de otros realms, pero rechaza `SharedArrayBuffer`, `ArrayBuffer` redimensionables y búferes desconectados, al no poder garantizar una instantánea estable.
- `src/text-document-reader.ts` ahora decodifica y construye el mapa byte↔UTF-16 únicamente desde esa instantánea. Se evita que propiedades/métodos propios falsificados cambien los bytes procesados o eludan el límite de tamaño.
- `src/language-approved-lexicon-package.ts` reutiliza el mismo mecanismo; se eliminó la implementación duplicada de copia y se mantuvo el presupuesto agregado antes de cada reserva.
- `src/language-document-runtime.ts` está cubierto de extremo a extremo para demostrar que `processLanguageDocument` conserva los bytes autoritativos ante un `.subarray()` sobrescrito y aplica el presupuesto a la longitud intrínseca.
- `src/unicode-script-profile.ts` mantiene un índice paralelo de isolates. El PDI cierra el isolate más reciente sin recorrer todo el stack en cada PDI no emparejado; la auditoría adversaria evita el patrón cuadrático y conserva los límites de incidencias y sus contadores exactos.

### Regresiones añadidas

- Métodos y propiedades `byteLength`/`subarray` falsificados.
- Presupuesto de bytes validado antes de copiar.
- Vistas parciales y vistas `Uint8Array` de otro realm.
- Rechazo de SharedArrayBuffer (incluido otro realm), ArrayBuffer desconectado y ArrayBuffer redimensionable cuando el host lo soporta.
- Captura de bytes compartida por lector documental, cargador de léxico y API pública del runtime.
- Auditoría bidi con 50.000 aperturas de embedding y 50.000 PDI sin isolate, comprobando conteos, omisiones y límite de 1.024 incidencias.
- Aislamientos bidi anidados con embeddings internos, cierre PDI/PDF y offsets/contadores coherentes.

### Validación observada

- Commits de implementación: `e0b42ff` (captura común), `73f12bb` (lector), `ba0beef` (cargador de léxicos), `e4426bd` (auditoría bidi lineal).
- Commit de pruebas actual: `7b6c9a4e1381b8863e72d94095aa28520d0ac103`.
- [Área 1 #47219822034](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47219822034): type-check/build, tablas y auditorías Unicode, suite y benchmark, auditoría de paquetes propios, muestras originales y preflight completados en **success**. Suite: **2.158/2.158 PASS**, cero fallos; incluye la prueba nueva de anidamiento bidi.
- [Integración transversal #47219822127](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47219822127): seguía en ejecución al registrar esta nota. No se declara verde hasta observar la conclusión y sus conteos de las tres áreas.

### Límite de aceptación

Este avance cierra riesgos concretos de integridad de entrada y rendimiento del auditor bidi; no completa la aceptación lingüística integral. RUNTIME-30 permanece abierto: los fixtures de QA son técnicos/sintéticos, no gold ni revisión de hablantes nativos; siguen pendientes corpus de evaluación independiente y revisión humana por idioma/variante, calibración de la detección, morfología/sintaxis profundas, implementación de UAX #9 visual y paridad verificada en Android WebView, Electron, Windows y macOS. No se promueve el contador de aceptación lingüística por estas pruebas.


## Contención de excepciones en las cinco fronteras públicas — 3 de diciembre de 2026

Se añadió una capa de protección a las entradas externas para que un objeto con getters, proxies o accesores que lanzan excepciones no rompa el contrato de resultados:

1. `processLanguageDocument`: el límite público contiene excepciones inesperadas y devuelve `status: rejected`, `code: runtime-processing-failed`, `stage: internal`, con mensaje genérico que no revela el error original.
2. `readTextDocument`: el lector captura excepciones de acceso y devuelve un rechazo tipado `invalid-input`.
3. `loadApprovedLanguageLexiconFromPackage`: el cargador asíncrono captura getters/proxies y devuelve el estado `rejected`; no deja una promesa rechazada sin el contrato de dominio.
4. `segmentLanguageText`: el segmentador devuelve una falla tipada si no puede inspeccionar la entrada.
5. `analyzeLanguagePunctuation`: el analizador de puntuación devuelve una falla tipada y no expone el mensaje privado de una excepción.

Regresiones específicas añadidas en las suites de runtime, lector, léxico, segmentador y puntuación. Todas fuerzan un getter o proxy a lanzar y comprueban tanto el estado/código de retorno como la ausencia de filtración del texto interno.

### Commits

- Runtime público: implementación `8e65413e21e560683493d177dc7879fff0651ceb`; regresiones `5327d27d492776fd5275e8b4f9a7b9b1477ed91e`.
- Lector documental: implementación `15bf54ee932953f7de2326a67fae445bdbf0a267`; regresiones/corrección de proxy `281ad010f170eb0bb8e7cb84e78a845b75c28d65`, `bde43fd89e3d0b7d8a3c9e6350d7e92c5ba7666c`.
- Cargador léxico asíncrono: implementación `686b9fdf0297f078a8329462a3d9de4d0caed8ab`; regresiones `6c37c10a66b054ffca0e8c36b3bce9394c647f19`.
- Segmentador público: implementación `20b2a78256a2c2d13c99e3c4c0932e70ff8df5fb`; regresiones `8de3d60542ee3ffa23551d784458fd24576c1820`.
- Analizador de puntuación: implementación `8188ac10c9a717d1622906abe75652d26977d872`; regresiones `55a12c8a0738d18a4d9a6d1f14676c26ddbd0555`.

### Validación CI observada en `main`

- [Área 1 #47221167567](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47221167567): **2.164/2.164 PASS**, cero fallos; type-check/build, tablas Unicode, benchmarks, auditoría de paquetes propios, muestras originales y preflight de corpus aprobados.
- [Integración transversal #47221167777](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47221167777): Área 1 **2.164/2.164**, Área 2 **1.179/1.179**, Área 3 **2.499/2.499**, contratos **23/23**; total **5.865/5.865 PASS**, workflow `success`.

### Alcance que no cambia

La protección de excepciones hace las APIs públicas más resistentes; no añade datos lingüísticos ni altera el estado de aceptación. RUNTIME-30 continúa sin aceptación lingüística integral: **0/30 idiomas** y **0/97 variantes** aprobados nativamente/gold. En la adquisición actual constan 60/1.358 pares familia×variante con integridad estructural, pero 0 pares con revisión aprobada y 0/30 paquetes `READY_OFFLINE`. Se requieren corpus autorizados de origen verificable, revisión humana independiente/adjudicación, calibración y validación de hosts.


## Motor público 0.6.5 y scorer n-grama determinista — 3 de diciembre de 2026

### Contrato/runtime

- Se versionó `LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION` a **0.6.5**; el esquema público sigue en **1.0.0**.
- El incremento identifica el endurecimiento observable del contrato de errores: runtime documental, lector TXT/Markdown, cargador léxico asíncrono, segmentador, analizador de puntuación y scorer n-grama convierten entradas con getters/proxies que lanzan excepciones en respuestas tipadas genéricas, sin reflejar mensajes privados de la excepción.
- Se actualizaron las regresiones que fijan la versión pública a `0.6.5`.
- `docs/LANGUAGE_DOCUMENT_RUNTIME.md` actualiza el encabezado del motor y detalla el alcance de las fronteras protegidas. Los registros históricos 0.6.4 se mantienen como historial y no se reescriben.

### Evidencia estadística

- `scoreCharacterNgramProfileEvidence` y `scoreCharacterNgramProfileJsonEvidence` siguen siendo APIs opcionales, separadas de `processLanguageDocument`; no añaden latencia ni asignan el locale declarado por defecto.
- El scorer usa NFC y Full Case Folding propios con Unicode 18.0.0, mediante `normalizeUnicodeCanonical` y `foldUnicodeCase`. Se corrigió su advertencia pública, que atribuía erróneamente la normalización a datos del host; la advertencia ahora describe la normalización propia y mantiene pendiente la verificación de paridad en Node/browser/WebView/Electron.
- El scorer devuelve log-verosimilitudes ortográficas agregadas con `language.tag = und`. No devuelve probabilidades, confianza calibrada, asignación lingüística ni validación gold independiente; el perfil y sus resultados deben mantenerse privados.
- Se añadieron pruebas para getters/proxies hostiles en las entradas de perfil en objeto y JSON, además de pruebas que verifican el disclosure de Unicode 18.0.0 y descartan la afirmación anterior de normalización dependiente del host.
- Los perfiles n-grama entrenados no se integran automáticamente en el flujo documental: la carga de artefactos privados sigue siendo responsabilidad explícita del consumidor y la operación permanece opcional.

### Commits principales de la entrega

- Corrección del disclosure y protección de ambos scorers: `4713dc2b984fe58c393ef0f31caa5d20e4e9b505`.
- Pruebas de metadatos y accesores: `a409b8bceb6e2a6bec5d44ad8f3332cd63799915`.
- Motor 0.6.5: `ba09bbad7243865b4a2065e7d2dbbc8b8fbad3b3`.
- Regresión de versión pública 0.6.5: `cd4ca5b0983e112cd8a677e43864a74c873fbd0c`.
- Documentación del contrato 0.6.5: `3f3b23629fa1b9083e2df1282a095b777bd7ebc6`.

### Validación reproducida

- [Área 1 #47222194745](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47222194745): **2.165/2.165 PASS**, cero fallos; type-check/build, auditoría de normalización Unicode, tablas generadas, benchmark, auditoría de los 30 paquetes, muestras originales y preflight de corpus en `success`.
- [Integración transversal #47222194711](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47222194711): Área 1 **2.165/2.165**, Área 2 **1.179/1.179**, Área 3 **2.499/2.499**, contratos **23/23**; total **5.866/5.866 PASS**, cero fallos y workflow `success`.

### Límites que permanecen

El scorer no constituye detección automática calibrada. La existencia de la captura de entrenamiento Tatoeba de 115.414 oraciones documentada en DATA-167 no acredita persistencia local: esa ejecución informó que los ficheros estaban en almacenamiento temporal de GitHub Actions, no en el PC del propietario ni en un artefacto descargable. Tampoco convierte ese corpus en evaluación gold ni en aprobación humana. RUNTIME-30 mantiene **0/30 idiomas** y **0/97 variantes** aceptados integralmente hasta revisión nativa/gold independiente y paridad de hosts; los 60/1.358 pares familia×variante estructuralmente verificados siguen con **0 aprobados**.


## Sesión de scorer reutilizable — puntuación incremental — 3 de diciembre de 2026

### Implementación

Se añadió `createCharacterNgramProfileScorer({ profile, profileSha256, limits? })` a la API pública, exportada desde `src/index.ts`. La operación valida el perfil privado una sola vez (digest SHA-256, esquema, privacidad, metadatos por idioma y tablas hash) y devuelve una sesión en memoria con un método `scoreBlock(input)`.

La sesión:
- conserva una instantánea interna e inmutable del perfil validado;
- no vuelve a serializar el objeto original ni recalcular el SHA-256 en cada fragmento;
- no consulta el objeto mutable del llamador después de crear el snapshot;
- aplica a cada bloque sus propios IDs, revisión, offset UTF-16, texto y presupuesto;
- rechaza perfiles no válidos antes de exponer `scoreBlock`;
- contiene getters/proxies hostiles en la entrada de cada bloque.

Esto reduce trabajo repetido cuando el editor analiza muchos párrafos o revisiones del mismo manuscrito. La sesión permanece opcional: no se integra automáticamente en `processLanguageDocument`, no almacena ni imprime el texto fuente y no asigna un locale. Los resultados siguen indicando `language.tag = und`; los puntajes siguen siendo log-verosimilitudes ortográficas no calibradas, no probabilidades ni detección automática.

### Regresiones

- Tres fragmentos sucesivos puntuados con la misma sesión.
- El snapshot permanece estable aunque el llamador modifique posteriormente el objeto de perfil original.
- Digest SHA incorrecto rechazado antes de crear la sesión.
- Proxy hostil en `scoreBlock` convertido a error tipado genérico.

### Commits

- Refactor del scorer y sesión reutilizable: `db165773f23f5ccfaea3901d15c29e7b34a00be1`.
- Exportación pública desde el índice: `ecfd84d47524577d50d80cf1a5b056d9e6ab3af7`.
- Regresiones de sesión: `6efd707b2c0a58134fa0d98423fe96e227000c2f`.
- Guía de la sesión incremental: `957eca4ed6de659115c30b1328a14b8f37bb0182`.
- Referencia desde la guía del runtime: `a095a9bb89ee4daa4303c17518bccfaded7e5995`.

### CI reproducida

- [Área 1 #47222838669](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47222838669): **2.167/2.167 PASS**, cero fallos.
- [Integración transversal #47222838672](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47222838672): Área 1 **2.167/2.167**, Área 2 **1.180/1.180**, Área 3 **2.499/2.499**, contratos **23/23**; total **5.869/5.869 PASS**, workflow `success`.

### Límite de alcance

La sesión resuelve el coste de revalidar el mismo perfil en cada bloque; no entrena un nuevo modelo, no añade un motor neuronal y no sustituye la adquisición persistente ni la validación gold. El perfil real Tatoeba DATA-167 sigue siendo una ejecución temporal de CI según su propio manifiesto; no se afirma que esté guardado localmente. RUNTIME-30 sigue sin aceptación lingüística integral (0/30 idiomas y 0/97 variantes aprobados nativamente/gold).


## Plegado Unicode limitado a dos modalidades por fragmento — 3 de diciembre de 2026

Se eliminó trabajo redundante del scorer n-grama: antes calculaba Full Case Folding para cada idioma del perfil y solo reutilizaba después el texto preparado. Ahora calcula el texto preparado una vez para la modalidad `default` y, únicamente si el perfil contiene turco, una vez para `turkic`. Los candidatos de cada modalidad comparten las ventanas n-grama preparadas. En un perfil de 30 idiomas esto reduce hasta 30 transformaciones NFC/Case Folding por bloque a un máximo de 2.

La prueba añadida compara puntuación directa y puntuación de sesión para un bloque con `I/İ/ı/i`, ß/diacríticos y caracteres japoneses; exige igualdad exacta de candidatos, puntajes y metadatos. No modifica el modelo, los pesos, el suavizado, las ventanas ni la selección (que continúa desactivada).

- Commit de optimización: `3e351e069147e77cc6bcce9e23d9ad896f4276ca`.
- Regresión de equivalencia: `aba440c00600e84f03a27308f41e78631f34a3cc`.
- [Área 1 #47223408133](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47223408133): **2.168/2.168 PASS**, cero fallos; type-check/build y suite completados.
- [Integración transversal #47223408070](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47223408070): builds 1/2/3 completados; suites de áreas y contratos pendientes al registrar esta entrada.

La optimización afecta exclusivamente a preparación de fragmentos. El scoring sigue siendo opcional, privado y no calibrado; no produce probabilidades ni asignación de idioma.


## Validación transversal final de optimización n-grama — 3 de diciembre de 2026, 23:05 UTC

La validación que había quedado pendiente al registrar la optimización de plegado Unicode terminó correctamente en el commit `d5cd60ce76eefd538fefe7c8c439cae6dbb41e1d` de `main`.

- [Área 1 #47223631879](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47223631879): `success`, **2.168/2.168 PASS**, cero fallos; incluye la optimización de dos modalidades y su regresión default/Turkic.
- [Integración transversal #47223631831](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47223631831): `success`, Área 1 **2.168/2.168**, Área 2 **1.181/1.181**, Área 3 **2.499/2.499**, contratos **23/23**. Total **5.871/5.871 PASS**, cero fallos.

Esto valida el código y las integraciones estructurales en CI. No sustituye la aprobación gold/humana de hablantes nativos ni la paridad de ejecución en todos los hosts; los contadores de aceptación lingüística permanecen sin promover.


## Fábrica de sesión desde JSON privado exacto — validación final — 3 de diciembre de 2026

Se añadió `createCharacterNgramProfileJsonScorer({ profileJson, profileSha256, limits? })` para consumidores multiplataforma. El consumidor pasa la cadena JSON privada exacta y la huella entregada por el entrenamiento; la fábrica comprueba longitud de bytes, SHA-256 del UTF-8 exacto, JSON parseable y serialización canónica, antes de construir el snapshot privado de una sesión reutilizable. El consumidor ya no necesita hacer `JSON.parse` ni reserializar el artefacto por su cuenta.

La API queda disponible desde `src/index.ts` junto a `createCharacterNgramProfileScorer`. Ambas fábricas devuelven el mismo contrato de sesión `ready/rejected` y el mismo `scoreBlock`; la fábrica JSON crea la sesión una vez y los bloques posteriores no vuelven a leer ni parsear el modelo. Se cubrieron JSON exacto, dos fragmentos, SHA alterado y proxies hostiles.

- Implementación: `d15dca2b211f2b773fd2d84d59ef59368cda49b2`.
- Exportación pública corregida: `799d1834c38dc18076437c9747bb77a8f6109797`.
- Regresión JSON: `e72c93b5b2d649bc729cb8b847be2ae119d6215c`.
- Guía de uso: `ad6950f16d905ff78de558c07a408a412c9fd254`.

### CI observada

- [Área 1 #47224346482](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47224346482): **2.169/2.169 PASS**, cero fallos.
- [Integración transversal #47224346554](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47224346554): Área 1 **2.169/2.169**, Área 2 **1.181/1.181**, Área 3 **2.499/2.499**, contratos **23/23**; total **5.872/5.872 PASS**, workflow `success`.

La sesión sigue siendo un scorer estadístico ortográfico, privado y no calibrado. No asigna idioma ni convierte el perfil en un modelo neuronal; los 30 idiomas no se declaran gold ni aceptados integralmente por esta validación técnica.


## RUNTIME-30 — corte integrado 2026-12-04 UTC

### Evidencia confirmada

- Área 1 en el commit `6a4038094ae8fc15d00d52d1a86abfcfda18c8d2`: suite completa **2.212/2.212, cero fallos**. El log incluye la prueba pública `RUNTIME-30 public document processor resolves all 97 catalogued locale tags` y la cobertura de segmentación de bajo nivel de 97 etiquetas.
- Integración cruzada de Áreas 1–3: workflow [47254553743](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47254553743), `success`. Compiló las tres áreas, verificó los contratos, ingestó recursos originales hacia Área 2, ejecutó la interpretación de borradores sintéticos en 30 idiomas en Área 3 y pasó las suites unitarias/integración.
- Matrices Node.js 26 Windows y Linux del workflow 47254553693: `success`. La matriz macOS de ese commit quedó cancelada antes de finalizar al entrar commits posteriores; no se contabiliza como completada en ese corte.
- Lanzador Windows y reintento de UD: workflow [47255434451](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47255434451), `success`. Los lanzadores inicial y de reintento se probaron con npm simulado y rutas con espacios. El nuevo reintento exige preflight de Tatoeba antes de volver a adquirir UD train-only y no descarga corpus en la prueba CI.

### Cambio operativo añadido

- `1/REINTENTAR_UD_30_IDIOMAS.bat` permite reintentar UD sin repetir Tatoeba, siempre que la adquisición previa esté completa y pase la auditoría 30/30, conteos y SHA-256.
- Guía de uso y limitaciones: [DATA-153 / DATA-181](docs/DATA_153_WINDOWS_PRIVATE_CORPUS_LAUNCHER.md).
- Corte consolidado y gates restantes: [RUNTIME30_CIERRE_OPERATIVO_2026-12-03.md](docs/RUNTIME30_CIERRE_OPERATIVO_2026-12-03.md).

### Puertas que siguen abiertas

1. La adquisición persistente del corpus y perfiles en el PC del propietario todavía requiere ejecutar `ADQUIRIR_30_IDIOMAS.bat`; los datos de CI son temporales.
2. Los paquetes léxicos propios de zh, ja, th y vi siguen con revisión de hablantes nativos pendiente. No se promueven borradores ni perfiles UD externos a léxicos aprobados.
3. La segmentación de palabras de esas cuatro bases continúa parcial en el runtime general cuando no se proporciona un léxico propio aprobado para la variante exacta.
4. Las pruebas sintéticas/técnicas no son gold lingüístico, no acreditan detección automática de idioma ni comprensión semántica profunda, y no certifican paridad completa en WebView Android o Electron.

**Estado honesto:** ejecución técnica de los 30 idiomas y de las 97 etiquetas catalogadas, verificada por CI. La aceptación lingüística integral y la persistencia local aún no están cerradas.


## Endurecimiento del verificador CLDR y CI — 2026-12-04

Se detectó que `acquire-cldr-reference-data.mjs` todavía podía descargarse y escribir el snapshot CLDR al ejecutarse directamente con Node, aunque el comando npm de adquisición ya estaba bloqueado por la política vigente. Se cerró esa ruta:

- Commit `9168a206c95467f68f5662ec147f56543d6a6a78`: el ejecutable solo acepta `--check`; la verificación lee archivos locales, y se eliminaron las operaciones de red y escritura. Cualquier otra invocación falla mediante `assertExternalCorpusOperationDisabled`.
- Commit `46ae3af8864de70f3665eb088cc3806caee42c7d`: regresión de política que exige que el bloqueo ocurra antes de leer el manifiesto, y verifica ausencia de `fetch` y de operaciones de escritura.
- La primera suite integral detectó dos expectativas de prueba obsoletas en `cldr-reference-data.test.mjs` (lista de imports y texto de salida). Se actualizaron sin relajar las protecciones.
- Commit `a66b2c8642d9843929ca49fc1bcfb5db7a35096c`: corrección de esas expectativas.

### Evidencia de CI en la revisión a66b2c8

- Workflow Área 1 [47272947072](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47272947072): typecheck y build aprobados; suite completa **2.002/2.002 PASS**, 0 fallos; benchmarks, auditoría de paquetes propios y verificación de muestras originales también aprobados.
- Matrices Node.js 26 de Ubuntu y Windows: **success**, incluyendo typecheck/build, normalización Unicode, case folding y regresiones multilingües.
- La matriz macOS permanecía en cola en el momento de registrar esta entrada; no se declara aprobada.
- La CI no ejecutó adquisición de corpus, importación de textos ni entrenamiento externo: esos pasos quedaron omitidos conforme a `PROJECT_PERMISSIONS.md` y `AGENTS.md`.

Este cierre demuestra la seguridad del verificador local y la validez técnica de la suite de Área 1. **No constituye aceptación lingüística gold ni revisión nativa**: se mantienen pendientes la adjudicación humana por idioma/variante y los límites descritos en esta especificación.


## Staging de puntuación/tipografía — 2026-12-04

- Se registró la familia `punctuation-typography` en los 30 paquetes base mediante los commits `cd804b6249d11484f848132aadcb3c4990173321` (primeros 15 idiomas) y `8b73aa31eff26880fdf04863e6eb571e252fab49` (restantes 15).
- Total incorporado: **30 recursos / 180 muestras**, seis por idioma, con SHA-256 por subflujo y variante exacta del tag base.
- Versiones de paquete: `0.0.4`. Revisión de manifiesto y de filas: pending; derechos: pending.
- Actualización estructural: **90/1.358** pares declarados; 0 aprobados; 1.268 faltantes; 0/30 READY_OFFLINE.
- No se cuenta como corpus humano, gold o regla normativa. No se conecta al runtime. Las 67 variantes regionales no reciben cobertura.
- Verificador ampliado: compara el archivo maestro contra cada manifiesto y copia de paquete; `STAGED_PENDING_REVIEW` acredita solamente integridad técnica.

---

## Corte operativo comprobado — 2026-12-04 (política reference-only vigente)

Este corte separa la ejecución técnica del runtime de la aceptación lingüística y de cualquier adquisición de datos. Los porcentajes de aceptación no se elevan por una suite verde, fixtures sintéticas, perfiles históricos ni etiquetas de locale catalogadas.

### Evidencia de integración y CI en main

- HEAD observado al preparar este corte: `8d478a3d15e000c7de30bb1d745ee43c25b4bba0`.
- Área 1: workflow [#47276435671](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47276435671), commit `e016656690`: type-check/build, suite completa, benchmarks, auditoría de los 30 paquetes propios y verificación de muestras originales terminaron correctamente.
- Matriz Node.js 26 del mismo workflow: Linux, Windows y macOS terminaron en `success`.
- Integración transversal en el HEAD actual: [Cross-area #47276609396](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47276609396) y [Área 2-3 #47276609451](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47276609451), ambas en `success`.
- Los pasos de adquisición/importación/entrenamiento externo aparecen omitidos (`skipped`) en la validación vigente. No se adquirieron ni incorporaron datos externos en estas ejecuciones.

### Estado técnico del runtime

- La API pública `processLanguageDocument` tiene regresiones técnicas para las 30 bases del catálogo y para las 97 etiquetas de locale catalogadas; el locale se declara explícitamente y no se presenta como detección automática.
- La segmentación de grafemas es propia y determinista. Para 26 bases con separación ortográfica por espacios, existe un motor candidato propio; no equivale a análisis morfológico ni sintáctico completo.
- Para chino, japonés, tailandés y vietnamita, la segmentación de palabras exige un léxico propio aprobado para la variante exacta. Sin ese léxico, el runtime conserva las secuencias no clasificadas como `other` y declara `partial`; no inventa fronteras ni delega silenciosamente en ICU/CLDR.
- Los fixtures de las pruebas de léxico verifican integración y offsets; no son aprobaciones reales de hablantes nativos ni vocabularios de producción.

### Tres contadores que no deben confundirse

| Indicador | Estado verificable en este corte | Qué significa |
|---|---:|---|
| Cobertura técnica de rutas base | 30/30 probadas | La API y sus rutas técnicas se ejercitan con fixtures originales/sintéticos. No es aceptación lingüística. |
| Cobertura técnica de etiquetas catalogadas | 97/97 probadas | Se prueba el enrutamiento de locale catalogado; no valida cada variante con gold independiente. |
| Evaluación IA por idioma/variante/capa | Pendiente de medición | No se publica cobertura sin ejecutar el protocolo AI-led y registrar resultados por unidad. |
| Recursos lingüísticos AI-reviewed para zh/ja/th/vi | Pendiente | Requiere recursos propios por variante, mínimo de entradas, procedencia y evaluación IA; los loaders aún requieren adaptación. |
| Entrenamiento externo autorizado | Limitado a 30 fuentes exactas | Solo CC0/dominio público verificable de la allowlist; entrenamiento estadístico privado y temporales eliminados según PROJECT_PERMISSIONS.md. |

### Bloqueos reales para declarar el cierre

1. Revisión lingüística independiente por hablantes competentes y conjuntos gold originales para cada idioma/variante.
2. Léxicos propios por variante aprobados para zh, ja, th y vi; no usar los perfiles externos históricos como sustituto.
3. Implementación y validación específica de morfología, sintaxis, segmentación de cláusulas y diálogo donde el producto lo requiera.
4. Detección automática calibrada y evaluación de abstención; hoy el locale continúa siendo una entrada explícita.
5. Verificación visual bidi/UAX #9 y paridad de ejecución en los hosts objetivo (incluidos Android WebView y Electron).

**Regla de cierre:** una prueba técnica aprobada solo cierra el requisito de código que realmente ejercita. No convierte un recurso `pending` en `approved`, no convierte texto sintético en corpus humano y no eleva por sí sola RUNTIME-30 a 30/30 aceptado.
---

## Validación terminal de código e integración — 2026-12-04

**Commit validado:** `d3ef43a2f5668a1024b201357644a1fc9a5cd2be`.

- [Área 1 #47278461730](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461730): `success`; build/type-check, auditorías Unicode, **2.005/2.005 pruebas**, benchmark, auditoría de los 30 paquetes propios y verificación de muestras originales. Node.js 26 en Ubuntu, Windows y macOS: `success`.
- [Integración transversal #47278461668](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461668): `success`; builds de las tres áreas, ingesta de recursos originales locales en Área 2, interpretación de borradores sintéticos originales en los 30 idiomas, suites: Área 1 **2.005/2.005**, Área 2 **1.204/1.204**, Área 3 **2.583/2.583**, integración real **23/23**.
- [Regresiones sintéticas y guards de política #47278461805](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461805): `success`.
- [Guardas de código histórico Common Voice #47278461678](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461678) y [hard-stop de launchers Windows #47278461629](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461629): `success`.
- La ejecución de adquisición/entrenamiento externo [#47278461768](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461768) quedó `skipped`, conforme a `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`. No se descargaron ni incorporaron corpus externos.

**Interpretación:** la compilación, las suites técnicas y la integración entre áreas están verificadas. La aceptación lingüística gold sigue en **0/30 idiomas y 0/97 variantes**; estos PASS no equivalen a certificación de hablantes nativos, cobertura completa de variantes ni comprensión narrativa aprobada.

## Validación posterior — 2026-12-05: integración gramatical RUNTIME-30

- Commit \`f2cdaf7ee1e5afbe2e72b51929f4550b900cc64a\` añade el cruce de UPOS morfológico con dependencias sintácticas exactas y la salida \`grammaticalRelationProfiles\`.
- Resultado CI #47458743871: Node.js 26 en Ubuntu, Windows y macOS **3/3 success**; build/typecheck PASS; suite completa Área 1 **2.129/2.129 PASS**; benchmark, auditoría de paquetes de los 30 idiomas y verificación de muestras originales PASS.
- Las siete regresiones nuevas de la capa morfosintáctica aparecen aprobadas en la suite (tests 748–754).
- El resultado sigue limitado a anotaciones y recursos aprobados exactos. No es detección automática de idioma, parser general, validación gold humana ni aceptación 30/30.
- El recorrido E2E con paquetes morfológico y sintáctico verificados fue añadido como prueba específica; su CI está pendiente de esta actualización.

**Estado de aceptación lingüística:** no elevar de 0/30 bases y 0/97 variantes hasta tener revisión independiente y conjuntos gold aceptados. Los borradores originales y las pruebas sintéticas no sustituyen esa revisión.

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

### 2026-12-05 — alineación de conector con tokens sintácticos

- Se añadió connectorTokenIds y connectorTokenAlignmentStatus al perfil de clauseEvidence.
- Estados: not-present, exact-token, multi-token-span, partial-token-overlap y outside-token-spans.
- Un conector multi-token se acepta solo cuando cubre por completo los tokens y coincide con sus límites externos. Un span que corta un token queda parcial y emite warning; no se corrige ni normaliza el texto.
- Runtime actualizado a schema 1.8.0 / engine 0.6.26; perfil de relaciones a schema 1.5.0 / engine 0.5.0.
- Se añadieron pruebas para conector de un token, conector multi-token y span parcial dentro de una palabra, además de la comprobación E2E del conector temporal.
- CI de esta actualización pendiente. No reutilizar el PASS previo de 2.146/2.146 como aceptación del cambio de alineación de tokens.


## 2026-12-05 — nueva cobertura integrada de cinco capas (implementación pendiente de CI)

Se incorporó una regresión end-to-end en `tests/language-document-multilayer-30-integration.test.mjs` que procesa cada uno de los 30 idiomas base a través de `processLanguageDocument` con paquetes sintéticos propios cargados por los loaders verificados. Comprueba morfología, sintaxis, conciliación gramatical, significado contextual, roles semánticos, pragmática y spans UTF-16. `npm run verify:runtime-30` incluye esta suite.

Esta prueba verifica integración técnica de las capas, no exactitud lingüística ni aceptación por hablantes. Los fixtures son sintéticos, no gold; los recursos de producción continúan pendientes de revisión independiente. El resultado de CI de este cambio está pendiente y no se reutilizan resultados anteriores para declarar PASS.

 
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
