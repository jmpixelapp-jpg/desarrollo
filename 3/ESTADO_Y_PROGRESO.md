## 2026-12-07 — RNN v0.7.0: entrenamiento y evaluación completados

- Workflow #47814743781: suite completa aprobada y entrenamiento completado; artefacto agregado privado #16058105704.
- DATA-77: 1.940 documentos; 3.656 train, 1.496 calibration, 10.368 test; 30 idiomas y 97 tags en los datos originales; 0 ejemplos externos.
- RNN v0.7.0 / reporte schema 2.4.0: test weak-label accuracy 79,880%, macro balanced accuracy 51,601%, macro-F1 46,305%.
- Recall positiva por cabeza: character 10,53%, memory 0%, event 9,70%, dialogue 89,16%, reference 0%, temporal 2,82%, causal 0%, coherence 0%.
- La calibración seleccionó macroTaskBalancedF1 52,265% (balanced accuracy 52,850%, macro-F1 51,693%); el test independiente no confirma aún una mejora suficiente de cobertura positiva.
- Conclusión: la calibración armónica y los pesos 0,85 / cap 12:1 evitan parte de la sobrecorrección de v0.6, pero el RNN sigue sin recall positivo en cuatro cabezas. No es comprensión general ni gold humano; productionEligible=false.
- Prioridad siguiente: dejar de ajustar pesos sobre weak labels y conectar un paquete externo narrativo CC0/dominio público con recibos por obra, derechos y anotaciones weak explícitas. No marcar externalExamples>0 hasta que el loader valide un paquete real.

## 2026-12-07 — objetivo combinado de calibración RNN

- La ejecución v0.6.0 mostró que priorizar solo balanced accuracy puede premiar una sobrepredicción positiva que hunde macro-F1 (36,373%).
- El selector incorpora macroTaskBalancedF1, media armónica de macro balanced accuracy y macro-F1, como objetivo primario. Balanced accuracy y macro-F1 siguen como desempates; luego macro-task accuracy y micro accuracy.
- Pruebas de regresión aseguran que una pequeña mejora de recall no oculte una pérdida grande de precisión/F1.
- Próximo entrenamiento v0.7.0 usará este criterio combinado y ponderación de clase 0,85 con límite 12:1. El reporte deberá compararse contra v0.4, v0.5 y v0.6; no se acepta solo por accuracy.

## 2026-12-07 — resultados RNN v0.6.0 y ajuste v0.7.0

- Workflow #47813573614 completado correctamente; suite completa aprobada y entrenamiento RNN v0.6.0 finalizado.
- DATA-77: 1.940 documentos, 3.656 ejemplos train, 1.496 calibration y 10.368 test; 0 ejemplos externos.
- Evaluación weak-label v0.6.0: accuracy 58,401%, macro balanced accuracy 51,542%, macro-F1 36,373%. Recall positivo: character 10,53%, memory 17,54%, event 100%, dialogue 5,42%, reference 0%, temporal 100%, causal 0%, coherence 97,35%.
- La ponderación completa con límite 32:1 sobrecorrigió varias cabezas: event y temporal predijeron demasiados positivos; F1 cayó. No es una mejora aceptable aunque la balanced accuracy subió ligeramente.
- Nueva iteración v0.7.0: exponente 0,85 y límite 12:1, para equilibrar recall y precisión. Reporte schema 2.4.0. Se mantiene selección por macro balanced accuracy y macro-F1 sobre calibration.
- Próximo paso: CI y nuevo entrenamiento. Comparar las ocho matrices de confusión, recall positivo y F1; no desplegar si la ganancia de recall viene acompañada de colapso de precisión.
- Persisten 0 ejemplos externos en COMPRENSIÓN-30; el run externo de RUNTIME-30 es una línea separada. No se afirma gold humano ni producción.

## 2026-12-07 — RNN v0.6.0: ponderación inversa de clase limitada

- El entrenamiento RNN v0.5.0 (#47813039535) terminó y pasó todas las pruebas. Sobre DATA-77: 1.940 documentos, 3.656 ejemplos train, 1.496 calibration y 10.368 test; 0 ejemplos externos.
- Test weak-label: accuracy 79,986%, macro balanced accuracy 51,261%, macro-F1 45,860%. La recall positiva subió en character (10,5%), dialogue (87,4%), temporal (2,8%) y causal (3,6%), pero sigue en 0 en memory, event, reference y coherence.
- El exponente 0,75 fue insuficiente. Nueva iteración: ponderación inversa completa (exponente 1,0) con relación máxima 32:1 para evitar pesos extremos cuando una clase tiene muy pocos ejemplos; normalización de media 1 por tarea.
- Checkpoint versionado a 0.6.0 y reporte a schema 2.3.0; el informe expone exponente, límite y pesos efectivos.
- Se añade prueba de límite 32:1 y de media ponderada 1.
- Próximo paso: ejecutar suite/entrenamiento y comparar recall positivo por cabeza. El test se usa solo para evaluación final; selección continúa con calibration. Ningún checkpoint pasa a producción sin evaluación gold humana.

## 2026-12-07 — refuerzo de ponderación de clases minoritarias RNN v0.5.0

- El RNN v0.4.0 ya usaba pesos de clase basados en raíz cuadrada de frecuencia inversa, pero la evaluación mostró recall positivo nulo en siete de ocho cabezas.
- Aumentada la ponderación de clase de exponente 0,5 a 0,75, manteniendo normalización de media 1 por tarea. El peso por tarea conserva su raíz cuadrada independiente.
- Versión de checkpoint incrementada a 0.5.0; el reporte de entrenamiento pasa a schema 2.2.0 e incluye exponente y pesos de clase para auditoría.
- Añadida regresión que comprueba la relación exacta de pesos de clases minoritaria/mayoritaria y que es más fuerte que la raíz cuadrada.
- Próximo paso: ejecutar suite y entrenamiento completos; aceptar el cambio solo si mejoran macro balanced accuracy y recall positivo sin degradación severa de las otras cabezas. No usar el test para seleccionar hiperparámetros.

## 2026-12-07 — calibración balanceada del RNN v0.4.0

- Ejecución anterior en rama de desarrollo v0.3.0: workflow #47812395393, éxito técnico; 2.947 pruebas aprobadas y nuevo entrenamiento completado.
- Informe privado #16057100142: 1.940 documentos DATA-77, 3.656 ejemplos train, 1.496 calibration y 10.368 test; cobertura de datos 30/30 idiomas y 97/97 tags.
- El informe declara 0 ejemplos/fuentes/obras externas; no se atribuye aprendizaje de corpus externos.
- Accuracy test 87,741%; macro balanced accuracy 50,681%; macro-F1 47,808%. Siete cabezas no detectan positivos. El cambio de selección por sí solo no corrige el colapso de clase.
- La rama principal contiene RNN v0.4.0 con ponderación por tarea y clase; se crea una corrección independiente sobre main para que el selector use balanced accuracy y macro-F1 en calibration, sin tocar el test durante selección.
- La nueva ejecución debe revisar el efecto de ponderación por clase del v0.4.0 y comparar recall positivo por cabeza. El informe debe seguir marcando weak labels, no gold, y productionEligible=false.
- Corpus externos narrativos y Common Voice siguen separados: Common Voice aporta texto auxiliar de superficie lingüística; no se usa para afirmar comprensión narrativa.

## 2026-12-07 — CI aprobada: cronología de memoria entre capítulos

- Run Área 3 `47815097824` sobre commit `3d236be`: TypeScript PASS y suite completa **2.963/2.963**, 0 fallos.
- La corrección de `sourceEventId` compara el orden editorial de los documentos antes de comparar el orden cronológico interno; evita falsos rechazos entre capítulos y evita aceptar orígenes situados en capítulos posteriores.
- La suite cubre ambos sentidos interdocumentales y mantiene la regresión previa del mismo documento.
- Los runs de integración 2→3 y transversal asociados a commits cercanos fueron cancelados por ejecuciones concurrentes; esta aprobación corresponde a Área 3, no a una nueva integración completa.
- El entrenamiento externo real sigue pendiente del paquete privado DATA-148 revisado de Área 2. No se ha atribuido esta CI a adquisición ni entrenamiento de corpus externo.

## 2026-12-07 — corrección de cronología de memoria entre capítulos

- En `narrative-character-knowledge-evolution.ts`, la validación de `sourceEventId` ahora compara primero el orden editorial explícito de los documentos y, solo dentro del mismo documento, compara `chronologyOrder`. Antes comparaba los números de cronología entre capítulos, lo que podía rechazar erróneamente una fuente del capítulo anterior.
- Añadidas regresiones: fuente en capítulo anterior con número de orden interno mayor (aceptada) y fuente en capítulo posterior con número interno menor (rechazada). Se conserva el control previo de eventos del mismo capítulo.
- El compositor de proyecto `narrative-project-character-knowledge-context.ts` hereda esta validación porque usa el constructor de evolución existente.
- Commits: `d7b8f45` implementación y `3d236be` pruebas.
- CI de estos commits aún no disponible; no declarar la corrección validada hasta repetir build y suite de Área 3.
- Se descartó una implementación paralela redundante y se mantuvieron los contratos longitudinales existentes.
- Entrenamiento externo real pendiente: falta el paquete privado DATA-148 revisado de Área 2; no se ha consumido ni entrenado ningún corpus externo en esta sesión.


## 2026-12-07 — integración funcional Área 2→3 verificada

- Run `47813819535` completó con cancelación del workflow después de los pasos de validación: typecheck/build de Áreas 2 y 3 PASS; preparación del espacio privado y auditoría de disponibilidad/integridad PASS; auditoría de calidad del corpus original PASS; suite de Área 2 PASS; auditoría de QA asistido PASS; suite de Área 3 PASS; pruebas reales de integración Área 2→3 PASS.
- DATA-101, DATA-110 y DATA-149 quedaron SKIPPED; por tanto, esta ejecución valida contratos, builds, pruebas e intake, **no** adquisición ni entrenamiento externo.
- La siguiente ejecución `47814048267` volvió a superar el build de Área 2 y estaba ejecutando build de Área 3 al consultar el estado.

## 2026-12-07 — CI del pipeline externo de Área 3

- Run Área 3 `47813819510` sobre commit `fd30b2c`: TypeScript PASS y suite completa **2.961/2.961**, 0 fallos. La primera ejecución del validador (`47813163179` y `47813576166`) falló por una expresión regular de fecha sobreescapada; se corrigió y la ejecución posterior pasó.
- La prueba del adaptador ahora comprueba explícitamente que texto/transcripción incluyen el pin exacto de licencia y revisión de Wikisource, que la anotación incluye titularidad del proyecto y que la obra subyacente tiene revisión humana.
- Run posterior de integración Área 2→3 `47813819535`: build/typecheck de Área 2 y Área 3 PASS; preparación del espacio privado y auditoría de disponibilidad/integridad PASS; DATA-101 y DATA-110 SKIPPED; DATA-149 SKIPPED; auditoría de calidad del corpus original PASS. La suite de Área 2 estaba en curso al consultar el estado.
- El commit de la prueba explícita es `cd9934c`; la CI específica de Área 3 de ese último commit todavía no se ha observado. No atribuirle la aprobación del run anterior.
- Continúa sin existir evidencia de paquete DATA-148 narrativo listo ni entrenamiento externo real de COMPRENSIÓN-30.

## 2026-12-07 — pipeline privado Area 2→COMPRENSIÓN-30 integrado en Área 3

- Añadidos a `main/3` los scripts `prepare-narrative-neural-external-package.mjs` y `train-narrative-neural-sequence-from-external-package.mjs`, junto con pruebas de adaptador y entrenamiento.
- El adaptador consume el paquete privado Wikisource de Área 2 y un manifiesto humano por obra con secuencia, partición y revisión de privacidad. Verifica SHA-256, pin exacto de página/revisión/licencia, derechos de obra y transcripción, atribución, variante regional, privacidad y datos identificables; genera etiquetas débiles para las ocho tareas sin presentarlas como gold.
- El validador por capas ahora reconoce tres evidencias distintas: revisión humana de derechos de obra, pin exacto de metadatos de licencia de plataforma para texto/transcripción y titularidad del código de anotación generado por COMPRENSIÓN-30. Se mantienen permisos de entrenamiento/comerciales, bloqueo NC/ND, atribución CC BY y obligación ShareAlike.
- El entrenador externo exige ocho tareas, continuidad de capítulos, ocho o más obras en train, al menos dos obras por tarea y dos obras independientes por clase; calibration y holdout deben cubrir todas las clases entrenadas y no compartir obras con otras particiones. Checkpoint e informes se guardan fuera del repositorio y no contienen texto fuente.
- Corregido además el chequeo de licencias CC BY/CC BY-SA para normalizar IDs antes de aplicar atribución y ShareAlike.
- Commits principales: `0643802` (evidencias por capa), `d0c807b` (adaptador), `1bdf494` (entrenador), `8b9138a` / `8e7b0ec` (pruebas), `65f1415` / `c455dde` (cobertura y diversidad por clase), `10c774f` (reglas de atribución), `d0053d5` (normalización de licencias).
- PR #493: https://github.com/jmpixelapp-jpg/desarrollo/pull/493, abierto como borrador para ejecutar validación CI del adaptador. En la última consulta no había runs/checks asociados a los commits creados por el conector; no se declara compilación ni suite aprobada para estos cambios.
- **Entrenamiento externo real aún no ejecutado**: no se descargó ni procesó corpus. Sigue siendo necesario el paquete DATA-148 revisado de Área 2, con manifiesto de secuencia/privacidad, y el runner privado `comprension30-private`. El baseline DATA-77 no se contabiliza como corpus externo.

## 2026-12-07 — resultado de ponderación por clase y suite ampliada

- La ponderación por clase está integrada y pasó CI: run `47811512056` (TypeScript y suite completa success); run de entrenamiento `47811512134` success. La nueva prueba de propagación del locale por memoria también pasó en `47811641671`: **2.950/2.950**, 0 fallos.
- La nueva evaluación DATA-77 sigue registrando `externalExamples=0`; acuerdo global con weak labels 85,995%. La ponderación recuperó parte de positivos en `character` (recall 10,5%) y `dialogue` (30,1%), pero `memory`, `event`, `reference`, `temporal`, `causal` y `coherence` aún no recuperan la clase positiva en ese holdout. `reference` continúa con 62,73% accuracy y 0,50 balanced accuracy.
- Conclusión: el reequilibrio ayuda parcialmente, pero no resuelve la debilidad de etiquetas heurísticas ni sustituye anotaciones narrativas externas revisadas. No declarar comprensión validada.
- Run de entrenamiento con clase ponderada `47811512134`; segundo run DATA-77 `47811641662` success. El nuevo run 2→3 `47811641661` y transversal `47811641625` aún están en curso.
- El flujo 2→3 continúa sin paquete narrativo privado: en el run previo `47811076076`, DATA-101/DATA-110 y DATA-149 se omitieron. El paquete DATA-148 y el runner privado siguen siendo condición para entrenamiento externo real.

## 2026-12-07 — ponderación de clases minoritarias en las ocho cabezas

- El entrenamiento DATA-77 más reciente reveló colapso a la clase mayoritaria en varias tareas: en evaluación `reference` alcanzó 62,73% de accuracy pero 0,50 de balanced accuracy; `character`, `memory` y `event` tampoco predijeron positivos en ese holdout. Es una limitación real del weak-label baseline.
- Se añadió ponderación por clase con raíz cuadrada inversa de frecuencia, normalizada a media 1 dentro de cada tarea; se combina con el balance de tareas existente y se registra `classLossWeights` en el informe.
- Añadida prueba que comprueba que las clases minoritarias reciben mayor peso sin cambiar la escala media de cada tarea.
- Commits: `ddbddce` (algoritmo), `46c775b` (regresión).
- CI/entrenamiento de repetición disparados sobre `46c775b`: Area 3 run `47811512056`, COMPRENSIÓN-30 training run `47811512134`, integración 2→3 `47811511930`, transversal `47811511955`. Pendientes en la última consulta.
- No se ha usado el weak-label baseline para afirmar comprensión experta; se comparará macro-F1/balanced accuracy tras la repetición.

## 2026-12-07 — validación de segmentación Unicode y estado de integración

- CI de Área 3 sobre el código actualizado: TypeScript PASS y suite completa **2.949/2.949** en runs `47811076175` (main) y `47811098272` (PR #488).
- La primera ejecución de PR #488 detectó la omisión accidental de `sampleNarrativeContextTokens`; se restauró con locale exacto y la siguiente suite completa pasó. No ocultar el intento fallido.
- PR #488: https://github.com/jmpixelapp-jpg/desarrollo/pull/488, mergeable, draft; CI de Área 3 aprobado.
- Integración Área 2→3 del main, run `47811076076`: builds de Folder 2 y 3 aprobados, preparación/auditoría del espacio privado aprobadas; DATA-101 y DATA-110 **SKIPPED**, DATA-149 **SKIPPED**. Suite Folder 2 aún en curso en la última consulta. No se adquirió corpus narrativo externo.
- Entrenamiento COMPRENSIÓN-30 DATA-77 run `47811076134`: suite 2.949/2.949 aprobada; paso de entrenamiento baseline todavía en curso. Este flujo es DATA-77 original y no sustituye el entrenamiento externo.
- Integración transversal run `47811076143` y las integraciones sobre PR #488 `47811098217` / `47811098240` aún no concluidas en la última consulta.

## 2026-12-07 — segmentación Unicode por locale en el RNN

- El tokenizer del motor secuencial usa `Intl.Segmenter` con locale exacto BCP-47 (`variant`) y fallback determinista cuando el runtime no soporta el locale.
- El cambio se aplica al contexto de entrenamiento, memoria narrativa/inferencia y muestreo de secuencias. El conteo de cobertura ahora usa los mismos límites de palabra y descuenta los dos tokens reservados de idioma/variante.
- Se versiona la semántica del checkpoint a arquitectura `locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2`, versión `0.4.0`.
- Regresiones añadidas para chino, japonés, tailandés y birmano, y cobertura real de tokens tras reservar los tokens de condición.
- Commits: `a48f2fa` (tokenizer), `e15d133` (métrica), `8f200bc` (pruebas).
- No hay ejecución CI visible para el último commit en el momento de registrar este avance; no se declara build/typecheck/suite aprobados. No se descargó ni procesó corpus externo con este cambio.

## 2026-12-07 — macro-F1 sin ocultar clases predichas fuera del gold

- `macroF1` ahora promedia la unión de clases gold y predichas; `balancedAccuracy` promedia recall solo sobre clases gold. Evita omitir falsos positivos en clases que no aparecen como etiqueta real del holdout.
- Añadida regresión para una clase de evaluación no observada en entrenamiento.
- Commits: `1520eaa` (métrica), `08dc200` (prueba).
- CI de estos commits aún no observada.

## 2026-12-07 — obligaciones ShareAlike y versión del RNN

- La admisión por capas ahora exige `shareAlikeRequired: true` en cada capa CC BY-SA, para no perder la obligación al preparar informes/derivados. Se conserva el rechazo de NC/ND.
- Regresiones añadidas para CC BY-SA con obligación explícita y rechazo cuando falta; el test del motor también declara la obligación para su fixture CC BY-SA.
- Commits: `b0f0f5b` (validador), `f7b17e6` (regresión), `36486d9` (fixture del motor).
- Versión del motor secuencial actualizada a `0.3.1` para marcar el cambio de contrato de evaluación/memoria: `bd07a9a`.
- Estos commits son posteriores a la última CI observada; no se afirma que estén validados por CI.

## 2026-12-07 — corrección de regresión de admisión CC BY

- La primera CI del cambio de admisión confirmó **TypeScript PASS**, pero detectó una única prueba histórica que todavía exigía rechazar CC BY/CC BY-SA.
- Se actualizó esa prueba: CC0, dominio público, CC BY 4.0 y CC BY-SA 4.0 con permisos/revisión por capa deben pasar; CC BY-NC, CC BY-ND, sus combinaciones, Mozilla/Common Voice y fuentes excluidas deben seguir bloqueados. MIT se prueba como licencia independiente de anotaciones con atribución.
- Commit correctivo: `bfd3e9f`.
- La suite completa de la CI anterior fue 2.943/2.944; la repetición sobre el commit correctivo aún no tiene resultado visible. No declarar suite aprobada.
- Las integraciones 2→3 y transversal siguen sus propios estados; una ejecución transversal fue cancelada y no se cuenta como éxito.

## 2026-12-07 — desbloqueo de licencias narrativas por capa

- `narrative-neural-external-package.ts` deja de imponer CC0/dominio público como filtro global. Admite licencias revisadas individualmente cuando cada capa acredita descarga, almacenamiento, procesamiento, entrenamiento, evaluación, uso comercial, jurisdicción, privacidad y atribución.
- Mantiene bloqueos explícitos para NC/ND, unknown/unverified, fuentes Common Voice/Mozilla, LitBank y StorySparkQA; la declaración del manifiesto no puede sobreescribir una restricción expresa de licencia.
- La comprobación de jurisdicción brasileña se aplica cuando se invoca dominio público; no se usa como requisito universal para licencias que conceden los derechos necesarios.
- Se incorporan pruebas para CC BY 4.0, CC BY 3.0 US, MIT en anotaciones, y rechazo de NC/ND y fuentes excluidas.
- Commits: `9fc53b1` (validador), `2053bf9` (regresiones).
- CI no disponible para los commits nuevos en esta sesión; no se declara typecheck/build/suite aprobados.
- Esto elimina un bloqueo de código, no aprueba obras concretas ni significa que se haya adquirido o entrenado material externo. El paquete narrativo real continúa dependiendo del intake privado de Área 2 y de sus manifiestos por obra/capa.

## 2026-12-07 — integridad de relaciones en evolución de personajes

- `narrative-character-arc-synthesis.ts` rechaza autoenlaces de una anotación a sí misma y referencias duplicadas; antes podían convertirse en relaciones aparentemente `linked` o deduplicarse silenciosamente.
- Se añadieron dos regresiones para autoenlaces y duplicados.
- Commits: `2144555` (código), `6f8fd10` (pruebas).
- CI no disponible para estos commits en esta sesión; no se declara suite aprobada. La validación sigue siendo estructural y no infiere causalidad ni motivaciones.

## 2026-12-07 — métricas equilibradas para evaluación multitarea del RNN

- `narrative-neural-sequence-engine.ts` ahora calcula por cada tarea `macroF1`, `balancedAccuracy` y métricas por clase (`support`, `predicted`, `truePositive`, precision, recall y F1), además de conservar accuracy y conteos agregados.
- `narrative-neural-sequence-multitask-training.ts` expone esos campos tipados en `holdoutByTask`.
- Se añadió regresión para comprobar límites, claves y consistencia de los contadores por clase.
- Commits en `main/3`: `c9544ff` (implementación), `96d06ee` (prueba), `8c2fc62` (contrato tipado).
- **CI no disponible para estos commits en esta sesión**; no se declara typecheck, build ni suite aprobados. Las métricas siguen siendo evaluación del modelo frente a las etiquetas suministradas; no equivalen a gold humano ni a comprensión validada.
- La adquisición primaria sigue en Área 2. El PR #479 contiene la ruta de entrenamiento narrativo privado, pero requiere el paquete DATA-148 revisado y el runner `comprension30-private`; no se afirma que haya entrado corpus externo a COMPRENSIÓN-30 en esta sesión.

## 2026-12-05 — integridad de identidad en referencias indirectas y continuidad global

- La síntesis de continuidad ahora contrasta el `scopedCharacterId` del extremo relacionado con el índice de evolución de personajes: `reviewed-continuity` exige pertenencia y grupo exactos; `unlinked` no puede coexistir con una pertenencia indexada; `identity-conflict` sigue siendo una señal de revisión, no una resolución.
- Se rechazan listas de miembros scoped mal formadas, IDs vacíos y duplicados dentro del mismo grupo o entre grupos.
- Se añadieron tres regresiones sintéticas para discrepancia de grupo, estado `unlinked` incompatible y duplicación de ID scoped.
- Documentación: `docs/SINTESIS_CONTINUIDAD_IDENTIDAD_REFERENCIAS.md`.
- Commits: validación de claims `a7de9743`; regresiones de grupo `4de695bb`; rechazo de IDs scoped duplicados `aea32535`; regresión de duplicados `8fc2801b`; documentación `a715df7d`.
- **Validación pendiente:** el acceso disponible no ejecuta Node/TypeScript en el entorno del repositorio; aún no se declara build, typecheck, suite o CI aprobados.
- Se mantiene la frontera: los resultados son consistencia estructural entre informes; no demuestran resolución de identidad, comprensión narrativa ni aceptación lingüística.

## 2026-12-05 — evaluación aislada de las 97 variantes lingüísticas

- Se incorpora `src/multilingual-variant-interpretation-evaluation.ts`, que ejecuta el evaluador de interpretación por cada etiqueta exacta del catálogo de 97 variantes, sin mezclar registros de variantes hermanas.
- Cada variante sin documentos o sin gold adjudicado queda explícitamente `not-evaluated`; la cobertura del idioma base no se transfiere a sus variantes.
- Se publican pruebas sintéticas para inventario 30/97, aislamiento de variantes, rechazo de etiquetas incompatibles y duplicación de documentos entre ámbitos.
- Se exporta la nueva API desde `src/index.ts` y se documenta el contrato en `docs/EVALUACION_INDEPENDIENTE_97_VARIANTES.md`.
- Commits: implementación `31c26701`, pruebas `0c914d21` y regresión adicional no inglesa `eae8ce54`, documentación `fa7c5701`, exportación `0b60bdaf`, corrección de estado por variante `517ba228`.
- **Validación pendiente:** no hay ejecución CI asociada al HEAD ni resultados locales disponibles en esta sesión; no se declara type-check, build ni suite aprobados.
- El cambio no incorpora corpus externo ni modifica las carpetas `1/` o `2/`. Las pruebas sintéticas no constituyen gold humano ni aceptación lingüística.
 


> **OBJETIVO FUNCIONAL OBLIGATORIO — COMPRENSIÓN-30 (2026-12-05):** desarrollar comprensión real de escritos completos y capítulos en siete capacidades: (1) personajes y su evolución; (2) quién conoce cada información, cuándo y por qué vía; (3) referencias y diálogos directos e indirectos; (4) acontecimientos y cronologías; (5) causalidad, contradicciones y consecuencias; (6) interpretación coherente a través de obras y capítulos; (7) demostración mediante validaciones independientes en los 30 idiomas y 97 variantes objetivo. Este mandato dirige prioridades, código, pruebas y aceptación. Los detectores aislados, validadores, índices, tests sintéticos y pipelines que solo conectan módulos son medios, no prueba de comprensión integral. Desarrollar las siete líneas de forma funcional y en paralelo; registrar evidencia, incertidumbre y límites. La definición operativa y criterios de terminado están en [OBJETIVO_FUNCIONAL_COMPRENSION_30.md](OBJETIVO_FUNCIONAL_COMPRENSION_30.md). No declarar terminado por CI verde o cobertura sintética.

## 2026-12-05 — diagnósticos simultáneos de ambigüedad y fuente

- Se corrigió el recuento para que un mismo hallazgo pueda contribuir tanto a `ambiguousEvidence` como a `sourceMismatches` cuando ambas condiciones están presentes.
- Los contadores dejan de ocultar un conflicto de fuente solo porque la evidencia también sea ambigua. El estado principal del hallazgo conserva su precedencia y el contador legado `ambiguous` mantiene su compatibilidad.
- Se añadieron pruebas sintéticas para el caso combinado.
- Próximo paso: validar el cambio y extender la comprobación de diagnósticos solapados a cronologías y múltiples adquisiciones.

## 2026-12-05 — compatibilidad de contador agregado de ambigüedad

- Se reforzaron las pruebas del desglose de alineación para comprobar que `ambiguous` mantiene su semántica histórica agregada y sigue incluyendo conflictos de cronología y fuente, mientras los contadores nuevos los separan.
- Esto evita que un consumidor antiguo reciba un descenso aparente de incidencias al actualizar a la versión con diagnósticos desglosados.
- Próximo paso: mantener una prueba de contrato transversal que valide tanto los campos aditivos como el contador agregado en consumidores de informes.

## 2026-12-05 — diagnóstico desglosado de alineación diálogo-conocimiento

- El informe ahora separa `ambiguousEvidence`, `timelineMismatches` y `sourceMismatches`, manteniendo el contador histórico `ambiguous` para compatibilidad.
- Motivo: una evidencia epistemológicamente ambigua no es el mismo problema que una adquisición anotada en otra cronología o atribuida a otra fuente. Los diagnósticos deben permitir distinguirlos sin inferir causalidad.
- Se añadieron pruebas sintéticas para los tres contadores y su aislamiento mutuo.
- Próximos pasos: integrar estos contadores en los informes narrativos agregados; comprobar que los consumidores existentes toleran los campos aditivos; mantener la causalidad y comprensión fuera de las conclusiones automáticas.

## 2026-12-05 — corrección de aislamiento de cronologías en alineación diálogo-conocimiento

- La primera validación CI detectó un defecto residual en la corrección: el filtro de cronología se aplicaba a la lista ordenada para la evidencia, pero tres condiciones seguían consultando la lista global. Una adquisición alternativa podía alterar la clasificación temporal o propagar ambigüedad.
- Corregido: orden, evaluación de ambigüedad y validación de fuente usan exclusivamente las adquisiciones de la misma línea temporal. La regresión ahora también marca como ambigua la adquisición alternativa para comprobar que no contamina la clasificación.

- Se corrigió un caso de contaminación entre líneas temporales: adquisiciones del mismo destinatario e ID de información, pero pertenecientes a cronologías alternativas, podían convertir una alineación válida en «múltiples candidatos».
- La alineación ahora filtra primero las adquisiciones por la línea temporal explícita de la intervención. Si no existe ninguna en esa línea, informa `timeline-mismatch`; si existe, solo esas adquisiciones participan en la evaluación temporal.
- Se agregó una regresión con una adquisición compatible en la línea principal y otra en una línea alternativa. La alternativa no debe contaminar el resultado ni aparecer como evidencia de esa alineación.
- Se conserva la abstención en empates, múltiples adquisiciones dentro de la misma línea y evidencia ambigua. La coincidencia temporal no demuestra causalidad ni comprensión.
- CI pendiente.

import test from "node:test";
import assert from "node:assert/strict";
import { alignNarrativeDialogueWithKnowledge } from "../dist/index.js";

const snapshot={projectId:"dialogue-knowledge-project",documentId:"chapter-1",revision:4,language:"es",sourceFormat:"txt",text:"Ana reveló la clave. Bruno comprendió la pista."};
const evidence=(excerpt)=>{
 const start=snapshot.text.indexOf(excerpt);
 return {projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end:start+excerpt.length,excerpt};
};
const dialogue={utteranceId:"reveal-1",speakerId:"ana",recipientId:"bruno",timelineId:"main",chronologyOrder:10,status:"supported",eventKind:"disclosure",informationId:"clave-secreta",evidence:evidence("Ana reveló la clave.")};
const acquired={eventId:"knowledge-1",characterId:"bruno",knowledgeId:"clave-secreta",timelineId:"main",chronologyOrder:20,status:"supported",eventKind:"acquired",epistemicKind:"fact",sourceId:"ana",evidence:evidence("Bruno comprendió la pista.")};

test("aligns explicit disclosure and later acquisition without asserting causality",()=>{
 const report=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[acquired]});
 assert.equal(report.counts.compatibleTemporalAlignments,1);
 assert.equal(report.findings[0].status,"compatible-acquisition-after-utterance");
 assert.match(report.findings[0].explanation,/no demuestra causalidad/u);
});

test("flags prior acquisition, timeline mismatch and source mismatch",()=>{
 const prior=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[{...acquired,chronologyOrder:5}]});
 assert.equal(prior.findings[0].status,"acquisition-before-utterance");
 const timeline=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[{...acquired,timelineId:"alternate"}]});
 assert.equal(timeline.findings[0].status,"timeline-mismatch");
 const source=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[{...acquired,sourceId:"carla"}]});
 assert.equal(source.findings[0].status,"source-mismatch");
});

test("keeps missing and multiple acquisition candidates unresolved",()=>{
 const missing=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[]});
 assert.equal(missing.findings[0].status,"no-matching-acquisition");
 const multiple=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[acquired,{...acquired,eventId:"knowledge-2",chronologyOrder:30}]});
 assert.equal(multiple.findings[0].status,"multiple-acquisition-candidates");
});

test("rejects evidence not matching the exact snapshot",()=>{
 assert.throws(()=>alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[{...dialogue,evidence:{...dialogue.evidence,revision:3}}],knowledgeEvents:[acquired]}),/snapshot exacto/u);
});


test("reports eligible answer/disclosure turns that lack an explicit information ID",()=>{
 const unlinked={...dialogue,utteranceId:"reveal-unlinked",informationId:undefined};
 const report=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue,unlinked],knowledgeEvents:[acquired]});
 assert.equal(report.counts.eligibleUtterances,2);
 assert.equal(report.counts.candidateUtterances,1);
 assert.equal(report.counts.unlinkedUtterances,1);
 assert.deepEqual(report.unlinkedUtteranceIds,["reveal-unlinked"]);
});


test("isolates matching timeline acquisitions from same-information events in alternate timelines",()=>{
 const alternate={...acquired,eventId:"knowledge-alternate",timelineId:"alternate",chronologyOrder:1};
 const report=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[alternate,acquired]});
 assert.equal(report.findings[0].status,"compatible-acquisition-after-utterance");
 assert.deepEqual(report.findings[0].acquisitionEventIds,["knowledge-1"]);
});


## Validación de diagnóstico diálogo-conocimiento — 2026-12-05

- La suite independiente de calidad literaria pasó con los nuevos contadores desglosados: [run 47476702658](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476702658).
- La integración Área 2 → Área 3 pasó con builds independientes, suites unitarias y pruebas reales de integración: [run 47476702538](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476702538).
- Próximos pasos: propagar los contadores desglosados a informes narrativos agregados y verificar que los consumidores distingan ambigüedad epistemológica, conflicto de cronología y conflicto de fuente; revisar el contrato transversal en [run 47476781145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476781145).


## 2026-12-05 — trazas temporales y causales explícitas entre acontecimientos

- `traceNarrativeReferenceRelationsAcrossEvents` ahora expone `temporalTraces` y `causalTraces` además de los contextos de entidades y ciclos.
- Cada arista conserva ID, extremos dirigidos, relación, evidencia y estado upstream (`candidate`/`ambiguous` para temporal; `supported`/`ambiguous` para causal). No se reinterpreta una anotación candidata como hecho ni se infiere causalidad adicional.
- Se añadieron pruebas sintéticas de dirección/estado y de rechazo de extremos de evento inexistentes.
- Commits: implementación `a1149a79`; regresiones `c44cd6f4`. Validación de Área 3 e integración Área 2→3 pendientes al documentar; los workflows completos deben comprobarse antes de aceptar el cambio.
- Próximo paso: propagar estas trazas a consumidores narrativos y probar coherencia con la evolución de conocimiento de personajes, manteniendo separados orden temporal, transmisión de información e impacto causal.


## 2026-12-05 — integración de aristas dirigidas con observaciones de conocimiento

- `integrateNarrativeEventEpistemicBridge` ahora incorpora, para cada observación de conocimiento enlazada por evidencia exacta a un evento, las aristas temporales y causales adyacentes con dirección (`incoming`/`outgoing`), extremos, relación, estado y evidencia upstream.
- Se mantienen los IDs previos para compatibilidad. La presencia de una arista junto a una observación no se interpreta como causa de adquisición ni como prueba de transmisión o comprensión.
- Prueba añadida: verifica que una arista temporal `candidate` y una causal `ambiguous` conservan dirección, tipo y estado en ambos extremos.
- Commits: `9e222787` implementación; `8d49ce58` regresión. Suite Área 3 terminó en `success` en [run 47478167141](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478167141). La ejecución previa detectó fixtures sin arrays de aristas; se corrigieron los fixtures y la suite posterior pasó.
- Próximo paso: contrastar estas aristas con anotaciones explícitas de transmisión de conocimiento y sus adquisiciones previas, manteniendo el requisito de evidencia exacta y líneas temporales compatibles.


## 2026-12-05 — orden editorial global explícito de documentos

- Se añadió `src/narrative-work-document-order.ts` y se exportó desde `src/index.ts`.
- El constructor valida el inventario de documentos, las revisiones exactas, IDs canónicos y posiciones editoriales únicas; rechaza documentos ajenos, revisiones obsoletas y asignaciones duplicadas.
- Distingue salida `complete` de `partial`; enumera documentos sin orden y nunca los acomoda por título, ID, nombre de archivo, fecha ni posición de entrada.
- La posición editorial queda separada de la cronología diegética, por lo que no convierte el orden de capítulos en orden de acontecimientos.
- Prueba añadida: `tests/narrative-work-document-order.test.mjs`, con casos completos, parciales, lista vacía, duplicados, documentos ajenos, revisiones obsoletas, entradas malformadas e inmutabilidad.
- Documentación: `docs/ORDEN_EDITORIAL_GLOBAL_DOCUMENTOS.md`.
- Commits: implementación `6f55fd7b31d229255134a0b99cfd18f8b643a895`; pruebas `ba1cc88452a38346a36dd214ef4bec5fd3d39c1d`; documentación `8f53596cc2006e272518ab27d95c91470446e3f6`; exportación `a772b626ec33220d0778e2f5d7a83d9dc6b6fc06`.
- **Validación pendiente:** no se ejecutó TypeScript/build/tests localmente; debe observarse CI del HEAD posterior antes de declarar el módulo aprobado.
- No se añadieron dependencias, corpus externos ni cambios fuera de `3/`.


## 2026-12-05 — auditoría temporal explícita entre documentos

- Se añadió `src/narrative-cross-document-temporal-audit.ts` y su exportación pública.
- Permite registrar enlaces temporales candidate/ambiguous entre eventos de documentos distintos, con evidencia validada exactamente contra snapshot y revisión.
- Admite before/after/during/contains/overlaps/starts/finishes/equals; normaliza únicamente before/after como precedencia estricta y detecta ciclos contradictorios.
- No deduce cronología desde el orden editorial, no confirma candidatos y no convierte relaciones temporales en causalidad.
- Pruebas: admisión, ciclos, relaciones de intervalo, endpoints inválidos, IDs duplicados, evidencia incorrecta e inmutabilidad.
- Documentación: `docs/AUDITORIA_TEMPORAL_ENTRE_DOCUMENTOS.md`.
- Commits: código `87ec51175ee951c243735dda247ae816e180e14d`; pruebas `7abb1827974830ff118e5d259e3bcb871d54ba77`; documentación `02cd5eefcfe3965f207dbd47c546568bb48b1122`; exportación `a12964ebee085b6731523644236d3f7a3925b457`.
- **CI/typecheck/build pendientes de confirmación**; no se declaran pruebas aprobadas.


## 2026-12-05 — síntesis cronológica global entre capítulos

- Nuevo `src/narrative-work-chronology-synthesis.ts`: consolida relaciones temporales intradocumentales e interdocumentales en un único grafo de consulta.
- Valida proyecto, IDs, extremos, correspondencia evento-documento y revisión documental vigente.
- Construye índices entrantes/salientes por acontecimiento y detecta ciclos de precedencia estricta que atraviesan capítulos.
- Mantiene estados candidate/ambiguous y separa relaciones de intervalo de precedencia; no usa orden editorial para inferir cronología.
- Pruebas y documentación publicadas; CI/typecheck/build aún no confirmados.
- Commits: código `0e1314711e77d88b828d7b83487cf6e76efc01d6`; pruebas `82169c72a03b802b9b52ce7a035d9451899c3a1e`; documentación `ad518df889f16649421072d6d5059b851b9f5e75`; exportación `5a1a32ae0e83c46d1322e4da58a4a0c060c76b15`.


## 2026-12-05 — conexión de orden editorial con conocimiento de personajes

- Nuevo `src/narrative-knowledge-editorial-order-adapter.ts`: adapta el informe editorial validado al contrato de orden que consume la evolución longitudinal de conocimiento y memoria.
- Rechaza proyectos distintos, órdenes parciales, inventarios incompletos, IDs duplicados y revisiones obsoletas.
- Evita que cronología de personajes y orden editorial se introduzcan manualmente con contratos potencialmente divergentes.
- Pruebas y documentación publicadas; CI/typecheck/build pendientes de ejecución confirmada.
- Commits: código `50f52e87d0a71b20855c1b9040b9b8cbfe88aa66`; pruebas `ac3ea00f250ea71847c022f9ea0ed93fb5ca863f`; documentación `1e201d65bd537a106011419485d7e76ce3d47cc7`; exportación `f5e11c342a79f65b16eaa3bb80fe61f2e2970941`.


## 2026-12-05 — puente cronología/conocimiento

- Nuevo `src/narrative-knowledge-chronology-bridge.ts`: vincula entradas de conocimiento con el índice cronológico únicamente mediante `sourceEventId` explícito.
- Comprueba proyecto, documento de evento y extremos de relaciones temporales; expone relaciones entrantes/salientes y alertas de ciclos de precedencia.
- Las entradas sin vínculo quedan enumeradas; no se infiere adquisición, comprensión o recuerdo por proximidad temporal. Memoria permanece separada de conocimiento.
- Pruebas y documentación publicadas. CI/typecheck/build aún no confirmados.
- Commits: código `c599eca6fe1ac8c3fc34cdbf09c62830c1c61b62`; pruebas `4ba4b23a6eb3611b22248498031acfd6c958039d`; documentación `f3d406bff26af1c293a8bea2921ee80d2bff5b05`; exportación `e8a8a5a294ba632008bc8ef197cdca675400b813`.


## 2026-12-05 — puente estados de personajes/cronología

- Nuevo `src/narrative-character-state-chronology-bridge.ts`: adjunta a facetas de evolución de personajes las relaciones temporales entrantes/salientes del `eventId` explícito.
- Valida proyecto, documento, revisión, checkpoint, evidencia y unicidad de relaciones; informa eventos sin correspondencia y marca participación en ciclos de precedencia.
- No infiere eventos por proximidad ni interpreta el tiempo como causa de cambio psicológico.
- Pruebas y documentación publicadas; typecheck/build/CI aún sin confirmar.
- Commits: código `cd2d9fa6` y limpieza `8fdb9c15`; pruebas `469bdb62` y corrección `9c717ea8`; documentación `d97145ea`; exportación `700cb378`.


## 2026-12-05 — síntesis integrada de continuidad narrativa del proyecto

- Nuevo `src/narrative-project-continuity-synthesis.ts`: reúne cronología global, puente de conocimiento/eventos, puente de estados de personajes/eventos y coherencia epistemológica global.
- Comprueba proyecto común, IDs de eventos/relaciones y correspondencia de documento entre evidencia, evento y checkpoint.
- Produce métricas conjuntas y cola de revisión para ciclos, entradas sin evento, facetas sin correspondencia y señales epistemológicas comparables/no comparables.
- No infiere vínculos ni causalidad. Pruebas y documentación añadidas; compilación/typecheck/CI aún sin confirmar.
- Commits: implementación `76ad154e`, validaciones `09e6f755`, pruebas `9b61aa8d`, documentación `c17b91c4`, exportación `9470a312`.


## 2026-12-05 — puente causalidad/cronología interdocumental

- Nuevo `src/narrative-causal-chronology-bridge.ts`: contrasta vínculos causales interdocumentales explícitos con precedencias temporales directas en ambas direcciones.
- Distingue anotación temporal compatible, conflicto que requiere revisión, orden no resuelto y correlación no causal. No calcula precedencia transitiva ni infiere causalidad desde el tiempo.
- Integrado opcionalmente en `narrative-project-continuity-synthesis.ts`; sus conflictos pasan a la cola de revisión del proyecto.
- Pruebas y documentación añadidas; typecheck/build/CI aún no confirmados.
- Commits: puente `155bd3e2`, optimización `238dcdfd`, pruebas `eb1e349b`, documentación `0a273f2a`, exportación `4d5c2062`, integración `c4d86f58`, limpieza `1a11bf05`, prueba de integración `bd5ac151`.


## 2026-12-05 — integración de coherencia global de referencias

- Se amplió `src/narrative-project-continuity-synthesis.ts` para aceptar opcionalmente `NarrativeGlobalReferenceCoherenceReport`.
- La síntesis valida versión/proyecto, unicidad de señales y su clasificación de revisión; agrega contadores de señales y afirmaciones y genera una cola `global-reference-review` sin presentar variaciones o ciclos como contradicciones demostradas.
- Pruebas añadidas para integración y discrepancia de proyecto. Typecheck/build/CI aún no confirmados.
- Commits: integración `969836ed`; pruebas `cbb5ab37`.


## 2026-12-05 — integración de contexto de cadenas de referencia

- `narrative-global-reference-coherence.ts` acepta ahora opcionalmente `NarrativeReferenceChainContextReport` y agrega cada contexto con vínculos indirectos como señal de revisión global.
- La señal conserva `findingId`, `candidateEntityId`, claim IDs, documentos relacionados y estado de ambigüedad/conflicto. La resolución permanece `not-confirmed`; no se declara correferencia ni identidad probada.
- Se agregaron pruebas de integración, conteo de contextos ambiguos/conflictivos y rechazo de proyecto distinto.
- Commits: integración `899bab59`; contrato `ff500219`; pruebas `72753871`. CI/build/typecheck todavía no confirmados.


## 2026-12-05 — consecuencias de personajes integradas en continuidad global

- La síntesis del proyecto acepta opcionalmente `NarrativeEventConsequenceBridgeReport`.
- Verifica proyecto, evento/documento contra la cronología, unicidad de eventos e IDs de impacto.
- Conserva impactos y crea `character-consequence-review`; calcula eventos con impactos, impactos totales y ambiguos.
- Pruebas añadidas para integración y rechazo de documento discordante. CI/build/typecheck aún no confirmados.
- Commits: implementación `f5408cb9`, normalización `7e868393`, pruebas `1c284d64`.


Ajuste posterior de validación: el agregador ahora comprueba estructura de eventos/impactos y estado `supported|ambiguous`, y añade efectivamente los IDs a `character-consequence-review`. Se agregó prueba de rechazo de `impactId` duplicado. Commits: `784f3c1ebe83abe33393f707f6f23a62f3e63cac` y `7f240e44de0722cc9ea3a947daf9d0ba50506375`. CI/build/typecheck continúan sin confirmación.

## 2026-12-05 — evolución de identidad integrada en continuidad global

- La síntesis acepta opcionalmente `NarrativeCrossDocumentCharacterEvolutionReport`.
- Contrasta facetas con el puente de estados mediante grupo, timeline, evento, tipo, IDs, documento y revisión exactos.
- Rechaza eventos/documentos ausentes y facetas con timeline sin correspondencia exacta.
- Expone contadores de grupos, facetas, correspondencias y estados ambiguos/pendientes. Añade pruebas positivas y de rechazo.
- Commits: `7ef625eb`, `80c8ffe1`, `9f96679d`. CI/build/typecheck no confirmados.


Corrección de verificación 2026-12-05: el primer flujo de calidad terminó con type-check correcto y 9 fallos de pruebas, todos originados en la fixture base de conocimiento sin `documentId`; se alineó con `d1`. Además, la integración de evolución de identidad ahora exige evidencia con documento/revisión concordantes, documentos únicos por grupo, IDs de faceta no vacíos y estados permitidos; las facetas ambiguas también entran en revisión. Nuevas pruebas para revisión documental obsoleta. Commits: `62c979da`, `873805a6`, `e3339f30`. La ejecución del nuevo commit está en curso; no se declara aprobada todavía.


Integración adicional 2026-12-05: la síntesis global ahora puede recibir `NarrativeReferenceChainContextReport` y contrastar afirmaciones indirectas con grupos de evolución de personajes usando únicamente igualdad exacta de `relatedEndpoint.scopedCharacterId` y `memberScopedCharacterIds`. Conserva `entityId` como espacio de identificadores distinto, exige `resolutionStatus: not-confirmed` y evidencia emparejada, contabiliza coincidencias/conflictos/sin grupo y envía las afirmaciones a revisión humana. Implementación `b4cd19e8`, pruebas `161bdd16`, documentación `6c6047aa`. Validación de área 3: el workflow de implementación terminó con éxito; la suite del commit con las pruebas nuevas está en curso en GitHub Actions. La integración 2–3 continúa pendiente; no se declara validada todavía.


## 2026-12-05 — integración directa del envelope de participantes de diálogo Área 2 → Área 3

- Se añadió `narrative-dialogue-participant-wire-adapter.ts` en Área 3 para consumir el envelope serializado `narrative-dialogue-participant-resolution` contrato `1.0.0`, sin importar código fuente de Área 2.
- `understandMultilingualProject` acepta opcionalmente el envelope y transfiere las referencias pronominales `unresolved` al análisis del snapshot exacto. Las referencias permanecen sin candidatos, `candidateStatus: unresolved` y `resolutionStatus: not-confirmed`.
- Se validan proyecto, documento, revisión, offsets UTF-16, fragmento literal, fuente de asignación y duplicados. Se agregan contadores de asignaciones y referencias importadas.
- Pruebas nuevas: importación válida y rechazo de evidencia de revisión obsoleta.
- Commits: `7b74938b` (adaptador), `e6bbeb89` (integración), `a2ba5e6f` (exportación), `19e60a5a` (pruebas). Type-check/build de Área 2 y Área 3 independientes ya habían pasado en el workflow 47496733024; suite con este cambio en ejecución 47497087440. Integración Área 2→3 en espera 47497087378. No se declara aprobada hasta el cierre de ambos flujos.


Endurecimiento adicional del wire de participantes: el adaptador conserva `status` y `processedInterventions` de cada documento. Cualquier `limit-reached` propaga `status: partial` al informe agregado, evitando ocultar truncamientos. Se añadió una prueba de regresión para el estado parcial. Commit: `91475e26`; prueba: `566eabb5`. El workflow 2→3 `47497151862` ya completó builds/type-check independientes de ambas carpetas y continúa ejecutando la suite de Área 2 antes de la integración real.


## 2026-12-05 — importación de candidatos pronominales de Área 2 en comprensión de proyecto

- Se conectó `discoverPronounAntecedentCandidates` de Área 2 con `understandMultilingualProject` de Área 3 a través de `adaptNarrativePronounAntecedents`, sin importaciones de código fuente entre paquetes.
- La entrada `pronounAntecedentDiscoveries` exige snapshots idénticos en proyecto, documento, revisión, idioma, formato y texto; conserva informes vacíos y rechaza duplicados por documento. Las referencias se agregan al contexto de diálogo del análisis documental y permanecen `not-confirmed`.
- Se añadió una prueba de integración real que invoca el extractor de Área 2 y consume su informe en Área 3, más casos de informe vacío y revisión discordante.
- Commits: `99657490`, `87cdb825`, `b3bf3aa4`. La CI de Área 3 y las integraciones cruzadas se están ejecutando sobre el nuevo commit; no se declaran aprobadas hasta completar las pruebas.


## 2026-12-05 — orquestación de la comprensión candidata dentro del análisis de proyecto

- `understandMultilingualProject` acepta `comprehensionDrafts` por documento y ejecuta la tubería candidata de cuatro familias cuando hay borradores suministrados.
- La tubería puede recibir `baseUnderstanding` y valida proyecto, documento, revisión e idioma; el orquestador reutiliza el análisis documental ya producido, sin duplicar ese pase.
- El informe conserva asociación documento/revisión, estado no productivo y cola de revisión humana; agrega contadores de documentos, módulos ejecutados y tareas.
- Pruebas nuevas cubren la orquestación de proyecto y el rechazo de un informe base de revisión discordante.
- Commits: `2d4fb88c` (reutilización base), `d68a447c` (orquestación), `348ef503` y `84822862` (pruebas). CI de Área 3 y flujos cruzados pendientes de resultado final.


### Reutilización segura del análisis base — 2026-12-05

Se reforzó la validación de `baseUnderstanding` en la tubería candidata: además de proyecto/documento/revisión/idioma, exige `sourceFormat` y longitud UTF-16 exacta del snapshot. Se añadió una regresión para formato discordante y longitud de texto distinta. Commits `6435d022` y `b01bbd93`. CI posterior a este cambio pendiente.


### Cola unificada de revisión de comprensión — 2026-12-05

Se añadió `comprehensionHumanReviewQueue` al informe del proyecto. Cada tarea mantiene `documentId`, `revision`, módulo de origen y la tarea tipada original. Prueba de integración de orquestación ampliada para verificar cantidad y procedencia. Commits `00fc2e5f` y `6b4abcd8`; CI pendiente.


## 2026-12-05 — endurecimiento de procedencia en referencias indirectas

- La síntesis de continuidad valida que `matchedEndpoint` y `matchedDocumentId` correspondan a la evidencia del extremo seleccionado, y que el extremo relacionado corresponda al otro documento de evidencia.
- Comprueba además la revisión del extremo relacionado y la consistencia de `evidenceDocumentRelation` con los documentos reales.
- Rechaza identificadores/endpoints incompletos antes de contabilizar o propagar claims a la cola de revisión.
- Se añadieron regresiones sintéticas para evidencia documental discordante y se actualizaron los fixtures de identidad para declarar endpoints completos.
- Commits: `ee30cede` (implementación), `5b8b92fd` (pruebas), `bda65884` (documentación). La validación CI de estos cambios está pendiente; no se declara aprobada todavía.


## 2026-12-05 — integridad global de la evaluación por variante

- La evaluación de 30 idiomas/97 variantes ahora valida procedencia de todas las anotaciones, predicciones y unidades antes de particionar los datos.
- Rechaza elementos huérfanos, idioma discordante, IDs gold o de predicción duplicados globalmente y unidades repetidas entre variantes.
- Se añadieron regresiones sintéticas para anotaciones gold huérfanas, predicciones huérfanas, idioma de unidad discordante e ID gold duplicado entre variantes.
- Se mantuvo el criterio: una variante sin gold humano adjudicado sigue sin poder declararse medida; fixtures sintéticos no son aceptación lingüística.
- Commits de implementación/pruebas/documentación: c26e2acb, e9aff01d, 105c326c, ea4a6039. La validación CI de la serie sigue pendiente.


## 2026-12-05 — corrección de convergencia/divergencia epistemológica longitudinal

- La clasificación final de una pareja de trayectorias usa el último checkpoint comparable, no la posición relativa de la primera coincidencia y la primera diferencia.
- Corrige falsos diagnósticos en historias no monotónicas: divergencia intermedia que vuelve a acuerdo, y acuerdo previo que termina en divergencia.
- Se agregaron dos regresiones sintéticas de tres documentos y se documentó el criterio en `docs/TRAYECTORIAS_EPISTEMICAS_0.1.0_2026-12-02.md`.
- Commits: implementación `f081f4a0`, pruebas `64d4d062`, documentación `5864bad2`. La validación CI de esta serie queda pendiente hasta completar la ejecución del commit actual.
- **Nota histórica (2026-12-05):** en ese momento la documentación registraba una limitación reference-only para COMPRENSIÓN-30. Esa restricción fue corregida por la reafirmación del propietario del 2026-12-06. La autorización vigente y sus condiciones están en `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md` y en `PROJECT_PERMISSIONS.md`.


## 2026-12-05 — integridad de identificadores en auditoría causal

- Los IDs de eventos y vínculos causales se comprueban ahora en toda la entrada antes de excluir elementos ambiguos; una aparición ambigua no puede ocultar una colisión con otra supported.
- Se agregaron dos regresiones sintéticas: ID de evento repetido entre ocurrencia ambigua y supported, e ID de vínculo repetido entre ocurrencia ambigua y supported.
- Documentación: `docs/AUDITORIA_CAUSALIDAD_NARRATIVA.md`.
- Commits: implementación `8e2505ae`, limpieza `45257d25`, pruebas `398f0b97`, documentación `503bffd2`. Validación CI pendiente.
- La causalidad sigue dependiendo de anotaciones explícitas y evidencia; correlación no se convierte en causa ni se infiere causalidad del texto automáticamente.


## 2026-12-05 — integridad de trazas interdocumentales de acontecimientos

- La integración de trazas ahora rechaza autorrelaciones temporales y causales y listas de entidades coocurrentes con IDs repetidos, evitando producir salidas estructuralmente inválidas o corregir silenciosamente la entrada.
- Se añadieron tres regresiones sintéticas y se documentó el contrato en `docs/TRAZABILIDAD_REFERENCIAS_EN_EVENTOS_0.1.0_2026-12-02.md`.
- Commits: implementación `1f04ce40`, pruebas `8257baff`, documentación registrada en este commit.
- CI pendiente; la validación del commit de trabajo más reciente debe confirmar type-check, build y suite.


## Validación CI — trazas de eventos y trayectorias epistemológicas — 2026-12-05

- Área 3 TypeScript build y suite automatizada terminaron en `success` para el commit funcional `1e4a9abe0f0f38a0ffd7bc30dec1ff2397df61d0`: [GitHub Actions 47501539417](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47501539417).
- El type-check, build y suite de Área 3 pasaron después de corregir los fixtures de continuidad y alinear una prueba de índice de entidades con el nuevo rechazo de duplicados.
- Esta validación corresponde al commit indicado; no certifica las integraciones interárea aún pendientes ni la aceptación lingüística 30/97.


## 2026-12-05 — integridad de procedencia en evolución de conocimiento y memoria

- Se endureció `narrative-character-knowledge-evolution`: `sourceChain` ahora requiere una ruta no vacía de hasta 64 fuentes, IDs canónicos, ausencia de ciclos/duplicados y raíz igual a `sourceId`; solo se admite con relación `transmitted`.
- Se añadieron regresiones sintéticas para raíz discordante, ciclos, fuentes repetidas e IDs malformados.
- Commits: implementación `b00d6f32`; pruebas `9ce34f7d`; documentación registrada en este commit.
- La validación CI de esta revisión queda pendiente. El control es estructural: no autentica fuentes ni convierte transmisión declarada en hecho verificado.


## 2026-12-05 — integridad del puente entre estados de personaje y cronología

- Se validan las referencias entrantes/salientes del índice de eventos contra el conjunto real de aristas temporales.
- Los ciclos deben ser cerrados y sus IDs de relación deben formar exactamente el camino declarado, sin duplicados ni aristas ausentes.
- Se añadieron regresiones sintéticas para ciclos abiertos, relaciones duplicadas, relaciones que no siguen el camino y listas del índice inconsistentes.
- Commits: implementación `f887dfd3`; pruebas `ef3ba397` y ajuste del ciclo válido `b9121ba9`; documentación en este commit.
- CI pendiente para esta serie. La presencia de un ciclo es una señal de revisión temporal, no prueba causalidad ni cambio psicológico.


## 2026-12-05 — determinismo de evolución de personajes

- Implementado: desempates de eventos y orden de transiciones mediante comparación ordinal UTF-16 independiente del locale del host.
- Regresión añadida para IDs con mayúsculas, minúsculas y caracteres acentuados.
- Evidencia: `3/tests/character-development-audit.test.mjs`; especificación: `3/docs/ORDEN_DETERMINISTA_EVOLUCION_PERSONAJES.md`.
- Pendiente: typecheck, build y suite del nuevo HEAD en CI. No se declara PASS hasta observar el resultado.
- No cambia la cobertura lingüística ni el estado de aceptación independiente 30/97.


## 2026-12-05 — orden reproducible del puente causal-cronológico

- Se sustituyó `localeCompare` en la ordenación de vínculos interdocumentales por comparación ordinal UTF-16 explícita.
- La salida del puente causal-cronológico ya no depende de la configuración regional del host al ordenar `linkId`.
- Regresión sintética añadida para `Z`, `a` y `ä`.
- Validación CI del nuevo HEAD pendiente; no se declara PASS hasta consultar el workflow asociado.
- Alcance: reproducibilidad del informe; no altera inferencias causales, temporales ni el estado de aceptación 30/97.


## 2026-12-05 — determinismo de coherencia epistemológica y referencial global

- Se sustituyó `localeCompare` en los ordenadores de señales epistemológicas y referenciales globales por comparación ordinal UTF-16 explícita.
- Los informes globales mantienen un orden serializado reproducible entre hosts con locales distintos.
- Regresiones sintéticas añadidas para IDs `Z`, `a` y `ä` en ambos integradores.
- Validación de typecheck/build/suite pendiente de CI del nuevo HEAD.
- No cambia el estado de aceptación lingüística 30/97 ni convierte señales de anotación en hechos semánticos.


## 2026-12-05 — orden determinista de la cola de revisión global

- Se eliminó la última ordenación dependiente del locale en la síntesis de continuidad del proyecto.
- La cola unificada de revisión se ordena ahora mediante comparación ordinal UTF-16, igual que los demás informes globales.
- Se añadió una regresión que reúne señales causales, epistemológicas, referenciales, temporales, de conocimiento y de estados de personaje en una sola cola.
- CI del nuevo HEAD pendiente; este cambio no eleva la aceptación lingüística 30/97.


## 2026-12-05 — alineación diálogo-conocimiento determinista

- Se sustituyeron los tres desempates dependientes de locale en la alineación de intervenciones y adquisiciones por comparación ordinal UTF-16.
- La salida conserva el orden estable cuando documentos, utterances o eventos tienen IDs Unicode y órdenes cronológicos empatados.
- Regresión sintética nueva con IDs `Z`, `a` y `ä`; no se ingirieron corpus externos.
- Validación CI del nuevo HEAD pendiente.


## 2026-12-05 — indexación de adquisiciones para alineación de diálogo

- La alineación diálogo-conocimiento construía candidatos recorriendo todos los eventos de conocimiento por cada intervención: hasta 100 millones de comparaciones en los límites admitidos.
- Se añadió un índice por pareja exacta `recipientId + informationId`, construido una sola vez y consultado por intervención.
- Se conserva el filtro de adquisiciones explícitas, la separación de cronologías y todas las salvaguardas epistémicas.
- Prueba sintética con 400 intervenciones y 400 adquisiciones independientes, verificando las 400 correspondencias.
- No se incorporaron corpus externos; validación CI pendiente.


## 2026-12-05 — orden determinista de auditoría de memoria

- Se eliminaron los desempates dependientes de configuración regional al ordenar eventos de memoria y elementos de revisión.
- La salida usa comparación ordinal UTF-16 para eventId, characterId, memoryId y reason.
- Nueva regresión sintética con identificadores de personajes `Z`, `a` y `ä`.
- No se incorporaron corpus externos; CI pendiente.


## 2026-12-05 — determinismo de evolución de conocimiento y memoria

- La consolidación entre documentos desempata entradas y tracks con comparación ordinal UTF-16, independiente del locale.
- Se añadió prueba de permutación de eventos con IDs Unicode; compara la secuencia de tracks y entradas.
- No se incorporaron corpus externos; validación CI pendiente.


## 2026-12-05 — integridad de relaciones en puente conocimiento-cronología

- El puente ahora rechaza IDs de relación temporal vacíos o duplicados y ciclos que referencian relaciones inexistentes.
- La ordenación de entradas vinculadas y no vinculadas usa comparación ordinal UTF-16, sin dependencia de locale.
- Se añadieron regresiones sintéticas para IDs duplicados, ciclos colgantes y orden Unicode.
- Validación CI del HEAD pendiente; no equivale a aceptación lingüística 30/97.


## 2026-12-05 — correcciones de regresiones del Área 3

- El CI del commit anterior ejecutó 2.870 pruebas: 2.867 pasaron y detectó 3 fallos en fixtures/expectativas preexistentes de ordenación y evidencia.
- Se corrigió el fixture de memoria para mantener constante la posición de evidencia al probar desempates por ID.
- Se corrigió el fixture de diálogo para que la evidencia corresponda a cada snapshot y se ajustó la expectativa al orden ordinal de IDs (`knowledge-10` precede a `knowledge-2`).
- Las correcciones están publicadas; el CI del nuevo HEAD queda pendiente de ejecución.


## 2026-12-05 — validación de IDs de conocimiento no vinculados

- La síntesis global de continuidad ahora rechaza IDs de entradas de conocimiento no vinculadas vacíos o repetidos, además de impedir que una misma entrada figure simultáneamente vinculada y no vinculada.
- Se añadieron pruebas de regresión para ambos casos.
- La validación CI de estos cambios está pendiente; no se declara aceptación lingüística 30/97.


## 2026-12-05 — integridad de evidencia diálogo-conocimiento y orden cronológico Unicode

- Se corrigió una regresión del fixture de alineación diálogo-conocimiento: cada adquisición de la prueba de ordenación ahora usa evidencia del documento/snapshot que le corresponde.
- En la síntesis cronológica se reemplazó `localeCompare` por comparación ordinal UTF-16 para ordenar relaciones y el índice de eventos.
- Se añadió una regresión sintética con IDs Unicode `Z`, `a` y `ä` para ambas salidas.
- Commits: fixture `a7755520`; implementación `b1002fca`; prueba `316c4254`.
- CI del nuevo HEAD en ejecución; no se declara PASS hasta revisar los tres workflows.
- No se ingirieron corpus externos ni se usaron como datos de entrenamiento; la aceptación lingüística independiente 30/97 sigue sin acreditarse.


## 2026-12-06 — reconciliación de autorización de corpus externos

- Se corrigió una contradicción documental: la enmienda del propietario del 2026-12-02 permitía utilizar datos textuales externos para entrenamiento, calibración y evaluación, pero documentos posteriores la habían marcado como sustituida o reference-only.
- El propietario reafirmó el 2026-12-06 que la autorización de COMPRENSIÓN-30 incluye el uso de corpus externos como datos, sujeto a derechos y términos de cada fuente.
- Política operativa central: docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md; también se actualizó el apartado específico de Área 3 en PROJECT_PERMISSIONS.md.
- Se mantienen las restricciones de desarrollo propio: no incorporar código, software, modelos, pesos, APIs o servicios funcionales de terceros.
- Área 2 conserva la adquisición primaria; Área 3 define requisitos y consume paquetes con manifiesto y revisión de derechos.
- Los 29 archivos históricos en cuarentena no se liberan automáticamente.
- Este cambio corrige documentación; no acredita descargas, corpus aprobados, entrenamiento ejecutado ni evaluación completada.


## 2026-12-06 — autorización de nuevos corpus externos y cuarentena histórica separadas

- Alineado `3/corpus/human/manifest.json` con la política vigente `OWNER-CORPUS-USE-COMPRENSION-30-2026-12-06`: COMPRENSIÓN-30 puede utilizar nuevas fuentes externas para desarrollo, entrenamiento, calibración y evaluación tras revisión individual de derechos, privacidad, procedencia y finalidad.
- Los 29 registros del lote histórico de `3/corpus/human/` permanecen en cuarentena: cero utilizables, cero elegibles para producto y sin autorización para procesamiento, testing, evaluación o entrenamiento. No se abrieron ni reutilizaron textos ni métricas derivados.
- Actualizadas las pruebas de política para distinguir el permiso general de nuevas fuentes de la decisión específica de cuarentena del lote histórico. Se conserva el bloqueo de evaluadores heredados LitBank/StorySparkQA hasta una admisión independiente.
- CI Área 3 `47615661154`: **2.874 pruebas aprobadas, 0 fallidas**; type-check/build y política documental aprobados.
- La adquisición primaria de nuevas fuentes y los paquetes de datos continúan siendo responsabilidad de Área 2. Área 3 consume paquetes con derechos/procedencia revisados mediante los contratos de integración.

## 2026-12-06 — CI de COMPRENSIÓN-30 y política de nuevas fuentes

- CI independiente Área 3 `47617128240`: **2.874/2.874** pruebas aprobadas.
- Integración Área 2→3 `47617154261`: **19/19** pruebas de integración aprobadas; Área 2 y Área 3 también aprobaron sus suites respectivas.
- Integración transversal `47617243826`: **34/34** pruebas de integración aprobadas y build de las tres áreas aprobado.
- La autorización de nuevas fuentes externas para desarrollo/entrenamiento/evaluación está separada de la cuarentena histórica. Los 29 registros históricos siguen con 0 utilizables; no fueron procesados ni reutilizados.
- La adquisición de nuevas fuentes narrativas para Área 3 todavía no se declara completada; la integración y las pruebas verdes no equivalen a un corpus externo narrativo adquirido ni a comprensión universal.

## 2026-12-06 — motor neuronal narrativo 0.2.0

- Actualizado `src/narrative-neural-engine.ts` a `unicode-ordered-ngram-mlp-multitask-v2`: bigramas/trigramas y ocho buckets posicionales aportan señales locales de orden.
- Los checkpoints guardan hashes de `workId` de entrenamiento; `evaluate()` rechaza obras repetidas entre entrenamiento y holdout.
- Checkpoints 0.1.0 incompatibles con 0.2.0: requieren reentrenamiento explícito.
- Añadidas regresiones para fuga por obra.
- **Estado:** implementación publicada pendiente de CI; no se ha ejecutado un nuevo entrenamiento con corpus externos ni se atribuyen métricas nuevas. El MLP sigue sin memoria secuencial de largo alcance.

## 2026-12-06 — entrenamiento 0.2.0 verificado

- GitHub Actions `47651741310`: entrenamiento multitarea y subida del artefacto completados con `success`.
- Datos ejecutados: 1.940 escritos DATA-77 asistidos por IA; 5.152 ejemplos de entrenamiento y 10.368 de evaluación; ocho tareas; 30 idiomas y 97 tags presentes en el reporte.
- Resultados débiles: pérdida 0,283792; exactitud train 86,0443%; concordancia holdout 92,1296%. En inglés 64,50% y `en-US` 59,03%.
- Los datos son originales asistidos por IA con etiquetas heurísticas, no corpus externo ni gold humano; el checkpoint sigue `productionEligible=false`.
- Artefacto privado `15987829030`; no se publicaron corpus ni pesos en Git.
- CI Área 3 `47651741315`: type-check y suite completados con `success`.
- Pendiente: incorporar paquetes narrativos externos admitidos de Área 2 y repetir evaluación independiente por obra/fuente; construir memoria secuencial de largo alcance y medir errores semánticos reales.

## 2026-12-06 — RNN secuencial 0.1.0 entrenada

- Implementada RNN Elman con BPTT, embeddings Unicode propios y ocho cabezas multitarea; añadido adaptador de spans de evidencia y validador de paquetes externos de Área 2.
- CI Área 3 final `47652786960`: type-check/build y 2.899/2.899 pruebas `success`.
- Entrenamiento `47652319162`: `success`; artefacto privado `15989081073`; 1.940 escritos DATA-77, 5.152 train, 10.368 holdout, 30 idiomas y 97 tags observados.
- RNN con muestreo uniforme: pérdida 0,319388; train 85,7531%; holdout 89,8148% frente a etiquetas débiles; cobertura media 99,6687%. `reference` 67,90%, inglés 62,67%, `en-US` 56,94%.
- La corrección de muestreo reduce la cobertura perdida: 80/5.152 ejemplos requieren muestreo uniforme; el promedio de cobertura es 99,6687%. No hay memoria entre capítulos.
- MLP ordenado 0.2.0: holdout 92,13%; la RNN no lo supera todavía. Ninguno es gold ni producción.
- Validador de paquete externo exige procedencia/licencia del texto y de las anotaciones por separado; el script admite `COMPRENSION30_EXTERNAL_NARRATIVE_EXAMPLES_JSONL`. En la ejecución actual se usaron 0 ejemplos externos.
- Integración Área 2→3 y transversal del último HEAD seguían pendientes al registrar este corte.

## Estado final de esta tanda — 2026-12-06

- Motor RNN propio entrenado con BPTT y muestreo uniforme de documento completo: holdout débil 89,8148%; cobertura media de tokens 99,6687%.
- CI Área 3: 2.899/2.899 pruebas aprobadas. Entrenamiento y checkpoint privados disponibles en run `47652658755`, artefacto `15988724139`.
- MLP ordenado v0.2.0 mantiene 92,13% de concordancia débil; la RNN no lo supera todavía.
- Contrato externo reforzado con revisión por obra, release, checksum, licencias separadas, permisos comerciales, privacidad y revisión de variante. No se adquirió ni entrenó corpus externo en esta ejecución.


## 2026-12-07 — auditoría de cobertura débil por idioma, variante y partición

- El informe del paquete externo débil ahora desglosa, para cada par exacto idioma/variante, los fragmentos y el balance de las ocho tareas por partición `train`, `calibration` y `test`.
- Se calcula `trainReadyForAllTasks` y se enumeran las tareas cuya partición train no contiene ambas clases weak. Esto impide interpretar una cobertura agregada como evidencia de que cada locale puede entrenarse de forma independiente.
- Se añadieron regresiones para verificar los conteos por partición y tarea en el fixture sintético del pipeline privado.
- Commits: `7d0bb533e3e5358f4ed495749b661cc030966bbf`, `73e1c47642a5fd39e36625631c350a9ee2b6e41a`, `319997bd3286b8a1f5d232a74667bf2a74455a14`.
- La cobertura es un diagnóstico de etiquetas automáticas débiles, no anotación humana ni comprensión validada. No se cambia `externalExamples=0` en DATA-77.
- Aún no se ha entregado `2/data/external-narrative-admission/fragments.jsonl`; por tanto no se ha realizado entrenamiento narrativo externo. Los cambios de esta tanda no tienen ejecución CI asociada al HEAD y no se declaran aprobados hasta ejecutar TypeScript y la suite.

## 2026-12-07 — salida operativa de cobertura por locale en entrenamiento privado

- El runner privado de COMPRENSIÓN-30 ahora expone directamente `targetLocaleCoverage` (objetivo 30 idiomas/97 variantes, observadas y ausentes) y `localeTrainingReadiness` (si el split train tiene ambas clases weak para cada una de las ocho tareas, y qué tareas fallan).
- El resultado ya no obliga a inspeccionar manualmente el informe auxiliar para detectar cobertura incompleta o locales no entrenables.
- La regresión del pipeline verifica que el runner devuelva la auditoría 30/97 y el estado de preparación del locale del fixture.
- Commits: `f3bd4c6` (salida del runner), `a5e4a41` (prueba).
- Los fixtures siguen siendo sintéticos; no son corpus externo. El paquete narrativo privado y la CI del HEAD actual siguen pendientes; no se declara entrenamiento narrativo real ni pruebas ejecutadas.

## 2026-12-07 — admisión estricta de idioma/variante en corpus narrativo

- El preparador privado ahora rechaza cualquier fragmento cuyo par exacto `language/variant` no esté registrado en el catálogo autoritativo de 30 idiomas y 97 variantes. Un código parecido o una variante inventada ya no puede inflar la cobertura observada ni entrar inadvertidamente al entrenamiento.
- Se añadió regresión que intenta admitir `es-MX-UNREVIEWED` y exige rechazo antes del entrenamiento.
- Commits: `2eb51ee` (gate del catálogo), `57e1c56` (prueba inicial), `abf6860` (corrección de fixture).
- La prueba se añadió al pipeline; no se declara ejecutada hasta que exista resultado de CI. No hay paquete narrativo privado admitido disponible en esta rama y no se ha ejecutado entrenamiento externo real.


## 2026-12-07 — auditoría explícita de cabezas ausentes por locale

- La evaluación del motor secuencial ahora publica `taskCoverageByLanguageVariant`: ejemplos por par exacto, cabezas presentes, cabezas ausentes y conteos por cabeza.
- Una evaluación parcial ya no puede parecer completa porque una cabeza sin ejemplos desaparezca silenciosamente de `byTaskLanguageVariant`. La cobertura se informa explícitamente sin convertir ausencia de datos en cero aciertos ni en validación.
- Añadidas regresiones para un holdout completo de ocho cabezas y otro parcial que solo contiene `event`; este último debe enumerar las otras siete como ausentes.
- Cambio de código y prueba registrados en la rama de trabajo. Pendiente ejecución de typecheck/suite CI; no se afirma que las pruebas hayan pasado.
- El entrenamiento narrativo externo real continúa bloqueado hasta la entrega y admisión del paquete privado revisado de Área 2. Esta mejora es de auditoría del motor, no incorpora corpus ni cambia `externalExamples`.


## 2026-12-07 — validación calendárica estricta del paquete narrativo

- La fecha `generatedAt` de la supervisión externa ya no se valida solo con `Date.parse`, que puede normalizar días imposibles. Se exige que la fecha ISO `YYYY-MM-DD` sobreviva una conversión UTC de ida y vuelta sin cambios.
- Añadidas regresiones para fechas no existentes (29/31 de febrero, 31 de abril y mes 13) y para una fecha válida.
- El cambio protege la trazabilidad temporal del paquete y evita que metadatos inválidos entren al entrenamiento. No incorpora corpus, no eleva etiquetas débiles a gold y no altera métricas de ejemplos externos.
- Pendiente ejecutar la suite y CI; no se declara validación aprobada.


## 2026-12-07 — aislamiento de continuidad por idioma y variante

- Corregido un cruce de contexto en la memoria secuencial: antes, fragmentos de traducciones/ediciones distintas de una misma obra podían agruparse bajo el mismo `continuityId`, mezclando idiomas o provocando colisiones de `sequenceOffset`.
- La continuidad ahora se particiona por la terna exacta `continuityId + language + variant`, tanto al validar offsets como al construir contextos de entrenamiento/evaluación. Así, cada traducción conserva su propia secuencia y no recibe fragmentos de otra variante.
- Añadida regresión con una misma obra en es-ES y en-US, offsets paralelos idénticos y ocho cabezas; espera dos flujos de continuidad independientes.
- Commits: `c90b5f9` (corrección) y `fc58edb` (prueba).
- La prueba está añadida, pero no se declara ejecutada ni aprobada: aún se requiere CI. Este cambio no incorpora corpus externo ni modifica el recuento de ejemplos externos; el paquete narrativo privado admitido de Área 2 sigue siendo requisito para entrenamiento narrativo real.


## 2026-12-07 — corrección de resolución de contexto tras aislar locales

- La regresión bilingüe introducida para separar continuidad por `continuityId + language + variant` permitió detectar una referencia interna que todavía consultaba los grupos usando solo `continuityId`. Corregida para resolver el mismo identificador compuesto al construir el contexto previo de cada fragmento.
- La comprobación de regresión entrena una obra paralela es-ES/en-US y exige dos grupos de continuidad independientes; ahora recorre también la construcción de contexto, no solo la agrupación.
- Commit: `0cc2958`.
- Pendiente ejecutar la suite/CI; no se afirma que el cambio haya pasado pruebas. No modifica el estado de admisión de corpus ni cuenta datos sintéticos como entrenamiento externo.


## 2026-12-07 — validación calendárica de las atestaciones de admisión

- El validador estricto del paquete narrativo ahora comprueba que las fechas de revisión de derechos por capa, privacidad, variante y anotación sean fechas ISO calendáricas reales, no solo cadenas con formato YYYY-MM-DD.
- Añadidas regresiones para fechas imposibles en la revisión jurídica, revisión de privacidad y revisión de variante; se conserva el control previo de `generatedAt`.
- Commits: `71fb3cc` (validador) y `77757cc` (pruebas).
- Pendiente comprobar CI de esta rama; este cambio refuerza la admisión y no significa que haya llegado corpus narrativo externo ni que se haya ejecutado entrenamiento narrativo real.


## 2026-12-07 — aislamiento por identidad canónica de obra

- El paquete narrativo externo estricto ahora exige `provenance.canonicalWorkId`, identificador estable compartido por la obra original, sus ediciones y sus traducciones. `workId` sigue identificando la edición/transcripción concreta y `continuityId` conserva la secuencia de esa representación.
- Las particiones train/calibration/test se comparan por `canonicalWorkId`, no solo por `workId`; así se rechaza una traducción o edición de la misma obra si aparece en otra partición con un identificador de representación diferente.
- El informe de entrenamiento contabiliza obras canónicas distintas por partición. Añadida regresión que simula un alias de edición en calibration con identidad canónica de una obra train y exige rechazo.
- Commits: `60940a9` (tipo de procedencia), `cf9088e` (gate de admisión), `6d57fc5` (aislamiento), `dab7be4` (fixtures), `eec1327` (regresión de fuga), más el reporte y sus aserciones.
- Área 2 debe proporcionar el mismo `canonicalWorkId` para todas las ediciones y traducciones de una obra; no inferirlo desde títulos ambiguos. Este contrato no admite ni descarga corpus por sí solo.
- Pendiente CI y paquete narrativo privado real. Los fixtures de prueba son sintéticos y no cuentan como entrenamiento externo.

- Endurecimiento adicional del contrato: el tipo TypeScript de `NarrativeNeuralExternalExample` ahora exige `provenance.canonicalWorkId` en compilación, además de la comprobación de runtime. Los tests también serializan JSONL con saltos de línea reales y verifican explícitamente la fuga train/calibration.
- Commits finales de esta iteración: `1f6c74d` (diversidad por obra canónica), `718f96a` (corrección y cierre de regresión), `0c37693` (campo obligatorio en tipo externo).


## 2026-12-07 — aislamiento canónico aplicado también al preparador weak

- La preparación del paquete de supervisión débil ahora detecta cruces train/calibration/test por `canonicalWorkId`, antes de emitir el paquete privado. Antes, esta fase temprana todavía comparaba `workId` y podía dejar pasar aliases de edición/traducción hasta el entrenador.
- La validación de continuidad (mínimo de dos fragmentos ordenados) permanece correctamente ligada a `workId`, que identifica la edición/transcripción concreta; el aislamiento de particiones usa la identidad de la obra subyacente.
- Nueva regresión directa para el preparador: cambia un ID de edición en calibration, conserva el canonicalWorkId de train y exige rechazo antes de entrenar.
- Commits: `75b970c` (validación en preparador) y `02e7f4c` (regresión).
- No se han descargado ni añadido textos de corpus. Fixtures sintéticos solo prueban el gate. CI pendiente.


## 2026-12-07 — evaluación del motor base protegida por obra canónica

- La comprobación de fuga del propio `NarrativeNeuralEngine` ahora calcula y compara los hashes de entrenamiento/evaluación con `canonicalWorkId` cuando está disponible; usa `workId` como fallback solo para datos internos antiguos/proyecto sin identidad canónica.
- Esto cierra el camino de evaluación directa del motor, que antes seguía comprobando únicamente `workId` aunque el pipeline externo ya aislara particiones por obra canónica.
- Nueva regresión: una edición/traducción con `workId` distinto y `canonicalWorkId` igual al de train debe rechazarse en `evaluate()`.
- Commits: `523cbbb` (motor) y `5519f5d` (prueba). La ejecución local de tests/CI no está disponible en esta sesión; no se declara validación aprobada.


## 2026-12-07 — fingerprints de identidad de obra reforzados

- Los checkpoints del motor ya no guardan hashes de obra de 32 bits para impedir fugas entre train y holdout: ahora usan una huella compuesta determinista de 64 bits (dos acumuladores independientes de 32 bits).
- La validación de carga exige el formato hexadecimal de 16 caracteres y los tests comprueban ese contrato. El hash de características lingüísticas del codificador permanece intacto; solo cambia la huella de identidad de obra.
- Commits: `cf07223` (motor/checkpoint) y `0ff1c56` (regresión).
- Cambio preventivo de integridad, no constituye entrenamiento ni mejora de métricas. Tests/CI todavía sin ejecución confirmada; paquete narrativo externo admitido sigue pendiente.
